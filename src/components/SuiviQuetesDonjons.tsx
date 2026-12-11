import { useEffect, useMemo, useState } from "react";
import { QUETES_DONJONS, type QueteLieeDonjon } from "../data/quetesDonjons";
import { DONJONS_SUCCES, TRANCHES, trancheDe, type Tranche } from "../data/succesDonjons";
import { GUIDES_BOSS } from "../data/guidesBoss";
import { IconeDonjon } from "./IconeDonjon";
import { ouEstLaQuete } from "../data/series";
import { EtatEnregistrement } from "./Enregistrement";
import { enregistrer, indiquerDerniereModification } from "../lib/enregistrement";
import { chargerEnCoursGuilde, chargerGuilde, chargerQuetesFaites, chargerTerminesParmi, enregistrerFiche, marquerEnCours, marquerQuete } from "../lib/donnees";
import { avecFiche, demanderFiche, suitLaFiche, type Fiche } from "../lib/alignement";
import { useSession } from "../lib/session";
import { estDispo, type Membre, type Personnage } from "../lib/types";
import { NomAvecPastille } from "./Pastille";
import { quetesLiees, TOUS_IDS_LIEES, campDe, compterLiees, realisablePar } from "./QuetesLiees";

// Onglet Quêtes de la page Donjons : les quêtes qui demandent d'agir dans un donjon, cochées comme partout ailleurs
// (une quête qui est aussi une étape d'une série partage son identifiant, donc sa case), avec qui s'y est positionné.

const sansAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const HORS_SERIE = "Autres quêtes";
const categorieDe = (id: string) => ouEstLaQuete(id)?.categorie.nom ?? HORS_SERIE;
/** Ce qui identifie un donjon, comme dans l'onglet Succès : icône, niveau et boss (la fiche de boss à défaut). */
function identite(nom: string, quetes: QueteLieeDonjon[]): { icone: string; niveau: number; boss: string } {
  // Version « (Aventure) » d'un donjon de la Source (quêtes de l'histoire, niveau 10) : icône et boss du donjon normal,
  // niveau de ses quêtes. Ses succès sont ceux du donjon normal, rangés sous celui-ci dans l'onglet Succès.
  const normal = nom.replace(/ \(Aventure\)$/, "");
  if (normal !== nom) {
    const twin = DONJONS_SUCCES.find((d) => d.nom === normal);
    if (twin) return { icone: twin.icone ? `/icones/donjons/${twin.icone}` : "", niveau: Math.min(...quetes.map((q) => q.niveau)), boss: twin.boss };
  }
  const lignes = DONJONS_SUCCES.filter((d) => d.nom === nom);
  if (lignes.length) {
    return { icone: lignes[0].icone ? `/icones/donjons/${lignes[0].icone}` : "", niveau: Math.min(...lignes.map((d) => d.niveau)), boss: lignes.map((d) => d.boss).join(", ") };
  }
  const guide = GUIDES_BOSS.find((g) => g.donjon === nom);
  if (guide) return { icone: `/icones/boss/${guide.slug}.webp`, niveau: guide.niveau, boss: guide.nom ?? "" };
  return { icone: "", niveau: Math.min(...quetes.map((q) => q.niveau)), boss: "" };
}
// Rangés comme l'onglet Succès : par niveau du donjon, puis par nom.
const DONJONS = Object.keys(QUETES_DONJONS)
  .map((nom) => { const quetes = quetesLiees(nom); return { nom, quetes, ...identite(nom, quetes) }; })
  .sort((a, b) => a.niveau - b.niveau || a.nom.localeCompare(b.nom));
const CATEGORIES_PRESENTES = [...new Set(DONJONS.flatMap((d) => d.quetes.map((q) => categorieDe(q.id))))]
  .sort((a, b) => (a === HORS_SERIE ? 1 : b === HORS_SERIE ? -1 : a.localeCompare(b)));

export function SuiviQuetesDonjons() {
  const { mesPersos, rafraichir } = useSession();
  // Fiche modifiée en cochant une quête d'alignement, en attendant que la session soit rechargée.
  const [fiches, setFiches] = useState<Map<string, Fiche>>(new Map());
  const [persoId, setPersoId] = useState(() => (mesPersos.find((p) => p.est_principal) ?? mesPersos[0])?.id ?? "");
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState<string | null>(null);
  const [tranche, setTranche] = useState<Tranche>(TRANCHES[0]);
  const [faites, setFaites] = useState<Set<string>>(new Set());
  const [enCours, setEnCours] = useState<Map<string, string[]>>(new Map());
  const [annuaire, setAnnuaire] = useState<{ persos: Map<string, Personnage>; membres: Map<string, Membre> } | null>(null);
  const [erreur, setErreur] = useState("");

  // Positionnements, sans ceux des membres qui ont fini la quête entre-temps (cochée depuis la page Quêtes, par exemple).
  const chargerPositions = () => chargerEnCoursGuilde(TOUS_IDS_LIEES).then(async (m) => {
    const finis = await chargerTerminesParmi([...m.keys()], [...new Set([...m.values()].flat())]).catch(() => new Set<string>());
    setEnCours(new Map([...m].map(([q, ps]) => [q, ps.filter((p) => !finis.has(`${p}|${q}`))])));
  });
  useEffect(() => {
    chargerGuilde().then((g) => setAnnuaire({ persos: new Map(g.personnages.map((x) => [x.id, x])), membres: g.membres as Map<string, Membre> })).catch(() => {});
    chargerPositions().catch(() => setErreur("Impossible de charger les positionnements."));
  }, []);
  useEffect(() => {
    if (!persoId) return;
    // Pas de date de dernière modification ici (seulement les cases) : l'indicateur attend le prochain enregistrement.
    chargerQuetesFaites(persoId, TOUS_IDS_LIEES).then((f) => { setFaites(f); indiquerDerniereModification(null); }).catch(() => setErreur("Impossible de charger vos quêtes."));
  }, [persoId]);

  // Les quêtes d'un autre camp sont barrées et ne comptent pas (même règle que l'onglet Succès).
  const alignement = (fiches.get(persoId) ?? mesPersos.find((p) => p.id === persoId))?.alignement;
  const realisable = realisablePar(alignement);
  const q = sansAccents(recherche.trim());
  const filtres = useMemo(() => DONJONS
    .map((d) => ({ ...d, quetes: d.quetes.filter((x) => (!categorie || categorieDe(x.id) === categorie) && (!q || sansAccents(x.nom).includes(q) || sansAccents(`${d.nom} ${d.boss}`).includes(q))) }))
    .filter((d) => d.quetes.length > 0), [q, categorie]);
  // Comme l'onglet Succès : une tranche de niveau à la fois ; une recherche parcourt toutes les tranches.
  // Une tranche vide pour la catégorie choisie est grisée ; si c'est celle affichée, on passe à la première non vide.
  const parTranche = useMemo(() => new Map(TRANCHES.map((t) => [t, filtres.filter((d) => trancheDe(d.niveau) === t).length])), [filtres]);
  const trancheVue = parTranche.get(tranche) ? tranche : TRANCHES.find((t) => parTranche.get(t)) ?? tranche;
  const donjons = q ? filtres : filtres.filter((d) => trancheDe(d.niveau) === trancheVue);

  const positionne = (id: string) => (enCours.get(id) ?? []).includes(persoId);
  const fixerEnCours = (id: string, oui: boolean) => setEnCours((m) => {
    const n = new Map(m); const l = (n.get(id) ?? []).filter((p) => p !== persoId);
    if (oui) l.push(persoId);
    n.set(id, l); return n;
  });

  // Un seul bouton par quête : à faire → en cours (orange, visible par la guilde) → faite (vert) → à faire.
  // Affichage immédiat ; la requête envoie l'état complet de la quête, le dernier clic gagne.
  function avancer(id: string) {
    const faite = faites.has(id), enCoursMoi = positionne(id);
    const apres = faite ? "afaire" : enCoursMoi ? "faite" : "encours";
    // Quête d'alignement ou d'ordre : la fiche du perso suit (niveau, ordre, rang), après confirmation si besoin.
    const moi = mesPersos.find((p) => p.id === persoId);
    const fiche = suitLaFiche(id) && apres !== "encours" ? demanderFiche(fiches.get(persoId) ?? moi, faites, id, faite, moi?.nom ?? "", persoId) : undefined;
    if (fiche === false) return;
    if (fiche) setFiches((m) => new Map(m).set(persoId, fiche));
    setFaites((f) => { const n = new Set(f); if (apres === "faite") n.add(id); else n.delete(id); return fiche ? avecFiche(n, fiche) : n; });
    fixerEnCours(id, apres === "encours");
    const pid = persoId;
    enregistrer(`quete|${pid}|${id}`, async () => {
      if (fiche) await enregistrerFiche(pid, fiche);
      await marquerQuete(pid, id, apres === "faite");
      await marquerEnCours(pid, id, apres === "encours");
      if (fiche) void rafraichir();
    }, async () => {
      setFaites(await chargerQuetesFaites(pid, TOUS_IDS_LIEES));
      await chargerPositions();
    });
  }

  if (!persoId) return <main className="page"><p className="vide">Crée d'abord un personnage dans Mon compte.</p></main>;
  return (
    <main className="page suivi-donjons">
      <p className="discret">Les quêtes qui demandent d'agir dans un donjon. Les cocher ici les coche aussi dans la page Quêtes. Un clic sur la case passe la quête en cours (orange) : la guilde voit que vous cherchez du monde. Un second clic la valide (vert).</p>
      <div className="suivi-donjons__filtres">
        {mesPersos.length > 1 && (
          <select value={persoId} onChange={(e) => setPersoId(e.target.value)} aria-label="Personnage">
            {mesPersos.map((p) => <option key={p.id} value={p.id}>{p.nom} ({p.classe} {p.niveau})</option>)}
          </select>
        )}
        <input type="search" className="donjons__recherche" placeholder="Quête, donjon ou boss…" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher" />
      </div>
      <div className="suivi-donjons__categories" role="group" aria-label="Catégorie">
        {[null, ...CATEGORIES_PRESENTES].map((c) => (
          <button key={c ?? "toutes"} type="button" className={`onglet${categorie === c ? " onglet--actif" : ""}`} aria-pressed={categorie === c} onClick={() => setCategorie(c)}>{c ?? "Toutes"}</button>
        ))}
      </div>
      <div className="onglets" role="group" aria-label="Tranche de niveau">
        {TRANCHES.map((t) => (
          <button key={t} type="button" className={`onglet ${!q && t === trancheVue ? "onglet--actif" : ""}`} aria-pressed={!q && t === trancheVue}
            disabled={!parTranche.get(t)} onClick={() => { setTranche(t); setRecherche(""); }}>
            Niv. {t}<span className="discret-taille onglet__compte">({parTranche.get(t)})</span>
          </button>
        ))}
      </div>
      <EtatEnregistrement />
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {donjons.length === 0 && <p className="vide">Aucune quête ne correspond.</p>}
      <ul className="index-liees">
        {donjons.map((d) => {
          const { faites: nbFaites, total } = compterLiees(d.quetes, faites, alignement);
          const nbAttente = d.quetes.reduce((n, x) => n + (enCours.get(x.id)?.length ?? 0), 0);
          return (
            <li key={d.nom} className="carte">
              <details open={!!q}>
                <summary className="suivi-donjons__tete">
                  {d.icone ? <img className="icone-donjon" src={d.icone} width={36} height={36} alt="" loading="lazy" /> : <IconeDonjon fichier="" taille={36} titre={d.nom} />}
                  <span className="suivi-donjons__titre">
                    <strong>{d.nom}</strong>
                    <span className="discret-taille">niv. {d.niveau}{d.boss && ` · ${d.boss}`}{q ? ` · tranche ${trancheDe(d.niveau)}` : ""}</span>
                  </span>
                  <span className="suivi-donjons__compte">
                    {nbAttente > 0 && <span className="badge badge--aide" title="Membres positionnés sur une quête de ce donjon">⏳ {nbAttente}</span>}
                    <span className="discret-taille">{total ? `${nbFaites} / ${total} faite${total > 1 ? "s" : ""}` : "autre camp"}</span>
                  </span>
                </summary>
                <ul className="suivi-donjons__quetes">
                  {d.quetes.map((x) => {
                    if (!realisable(x.id)) {
                      return (
                        <li key={x.id} className="suivi-donjons__quete--impossible" title={`Réservée aux personnages de ${campDe(x.id)} : ce personnage ne peut pas la faire.`}>
                          <span className="suivi-donjons__nom">
                            <span className="quetes-liees__croix" aria-hidden="true">✗</span>
                            <strong>{x.nom}</strong><span className="sr-only"> (non réalisable : réservée à {campDe(x.id)})</span>
                          </span>
                          <span className="discret-taille">niv. {x.niveau} · {categorieDe(x.id)} · réservée à {campDe(x.id)}</span>
                        </li>
                      );
                    }
                    const faite = faites.has(x.id);
                    const etat = faite ? "faite" : positionne(x.id) ? "en-cours" : "a-faire";
                    const attente = (enCours.get(x.id) ?? []).map((id) => annuaire?.persos.get(id)).filter((p): p is Personnage => !!p);
                    return (
                      <li key={x.id} className={`suivi-donjons__quete--${etat}`}>
                        <span className="suivi-donjons__nom">
                          <button type="button" className={`etat-quete etat-quete--${etat}`} onClick={() => avancer(x.id)}
                            aria-label={`${x.nom} : ${etat === "faite" ? "faite" : etat === "en-cours" ? "en cours" : "à faire"}. Cliquer pour passer à ${etat === "faite" ? "à faire" : etat === "en-cours" ? "faite" : "en cours"}.`} />
                          <strong>{x.nom}</strong>
                        </span>
                        <span className="discret-taille">niv. {x.niveau} · {categorieDe(x.id)}</span>
                        <div className="discret-taille suivi-donjons__objectif">{x.objectif.split(" ; ").join(" · ")}</div>
                        <div className="suivi-donjons__attente">
                          {attente.length > 0 && (
                            <span>En attente : {attente.map((p, k) => (
                              <span key={p.id}>{k > 0 && ", "}<NomAvecPastille perso={p} dispo={estDispo(annuaire?.membres.get(p.membre_id), p.id)} /></span>
                            ))}</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
