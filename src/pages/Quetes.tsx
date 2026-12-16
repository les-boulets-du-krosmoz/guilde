import type React from "react";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TexteEtats } from "../components/Etat";
import { NomAvecPastille, Pastille } from "../components/Pastille";
import { DOFUS, type Contenu, type Dofus, type Prerequis, type Quete } from "../data/dofus";
import { FicheCombat } from "../components/FicheCombat";
import { QuetesRepetables } from "../components/QuetesRepetables";
import { COMBATS_TACTIQUES, guideCombat, type GuideCombat } from "../data/combatsTactiques";
import { guideDuDonjon, lienGuide } from "../data/guidesBoss";
import { donjonDeLEtape } from "../data/donjons";
import { QuetesLiees, quetesLiees, TOUS_IDS_LIEES } from "../components/QuetesLiees";
import { astuceDe, ParcoursOptimise } from "../components/EncartOptimisation";
import { Fenetre } from "../components/Fenetre";
import { OPTIMISATION_GLACES } from "../data/optimisationGlaces";
import { donjonDuBoss, TOTAL_SUCCES } from "../data/succesDonjons";
import { BoutonDefi } from "../components/BoutonDefi";
import { TableauSucces } from "../components/TableauSucces";
import { AideEnMasse } from "../components/AideEnMasse";
import { IconeDonjon, imageDonjon } from "../components/IconeDonjon";
import { aDesQuetes, CATEGORIES, type Categorie } from "../data/series";
import { clicSurCarte } from "../lib/clicCarte";
import { ilYa } from "../lib/dates";
import { EtatEnregistrement } from "../components/Enregistrement";
import { enregistrer, indiquerDerniereModification } from "../lib/enregistrement";
import { chargerAides, chargerFiches, chargerGuilde, chargerMetiers, chargerQuetes, chargerQuetesFaites, toutesLesQuetes, chargerSouhaits, chargerSucces, definirSucces, definirSuccesPlusieurs, enregistrerFiche, marquerQuete, prefixeDofus, proposerAide, retirerAide } from "../lib/donnees";
import { ancetres, avancement, cocher, decocher, etapeActuelle, evaluerPrerequis, regrouperPrerequis, serieQuiDonne, type Acquis, type EtatPrerequis } from "../lib/quetes";
import { useSession } from "../lib/session";
import { avecFiche, campDe, campDeLaSerie, demanderFiche, ordreDe, PREFIXE_ALIGNEMENT, serieDuCamp, SERIES_D_ORDRE, suitLaFiche } from "../lib/alignement";
import { supabase } from "../lib/supabase";
import { estDispo, type AideEtape, type Membre, type MetierMembre, type Personnage, type QueteTerminee, type SuccesDonjon } from "../lib/types";
import { Chargement } from "./Acces";
import { NavigationFlottante } from "../components/NavigationFlottante";
import { ChoixPersonnage } from "../components/ChoixPersonnage";
import { CarteSerie, CatalogueSeries, ChoixSerie, Oeuf, type Progres } from "../components/CatalogueSeries";
import { Squelette } from "../components/Chargements";

type AuMemeStade = { perso: Personnage; dispo: boolean }[];

/** categorieImposee : affiche une seule catégorie, sans la barre des catégories (page Donjons, onglet Succès). */
export function Quetes({ categorieImposee }: { categorieImposee?: string } = {}) {
  const { persoId } = useParams();
  const { mesPersos } = useSession();

  if (!persoId) {
    const defaut = mesPersos.find((p) => p.est_principal) ?? mesPersos[0];
    if (!defaut) {
      return (
        <main className="page">
          <p className="vide">Crée d'abord un personnage dans <Link to="/mon-compte">Mon compte</Link>.</p>
        </main>
      );
    }
    // Intégrée à une autre page (Donjons) : on affiche directement le personnage principal, sans changer d'adresse.
    if (categorieImposee) return <QuetesPerso key={defaut.id} persoId={defaut.id} categorieImposee={categorieImposee} />;
    return <Navigate to={{ pathname: `/quetes/${defaut.id}`, search: window.location.search }} replace />;
  }
  return <QuetesPerso key={persoId} persoId={persoId} categorieImposee={categorieImposee} />;
}

function QuetesPerso({ persoId, categorieImposee }: { persoId: string; categorieImposee?: string }) {
  const { membre: moi, mesPersos, rafraichir } = useSession();
  const [params, setParams] = useSearchParams();
  const naviguer = useNavigate();
  const categorie = (categorieImposee ? CATEGORIES.find((c) => c.id === categorieImposee) : undefined)
    ?? CATEGORIES.find((c) => c.id === params.get("cat") && c.id !== "succes" && aDesQuetes(c)) ?? CATEGORIES[0];
  // Les succès de donjons ont déménagé dans la page Donjons : les anciens liens (?cat=succes) y mènent.
  const ancienLienSucces = !categorieImposee && params.get("cat") === "succes";
  // La catégorie « Succès » n'a pas de série : on garde une série par défaut pour le chargement des données.
  const estSucces = categorie.id === "succes";
  // Alignement : les apprentissages d'ordre sont dans la série du camp (lib/alignement), plus dans des onglets à part.
  const ongletsSeries = categorie.id === "alignement" ? categorie.series.filter((d) => !SERIES_D_ORDRE.has(d.id)) : categorie.series;
  const disponibles = (estSucces ? CATEGORIES[0] : { series: ongletsSeries }).series.filter((d) => d.quetes.length > 0);
  // Alignement : sans série choisie, on ouvre celle du camp de son perso (Bonta s'affichait toujours en premier,
  // et des membres de Brâkmar cochaient des quêtes de Bonta sans le voir).
  const campConnu = mesPersos.find((p) => p.id === persoId)?.alignement;
  const serieParDefaut = categorie.id === "alignement" ? disponibles.find((d) => d.id === (campConnu === "Brâkmar" ? "align-brakmar" : "align-bonta")) : undefined;
  // Sans série dans l'adresse : la dernière ouverte dans cette catégorie (on en suit souvent plusieurs à la fois).
  // Pas pour l'alignement : la dernière vue peut être celle de l'autre camp, on ouvre toujours celle du perso.
  const demandee = disponibles.find((d) => d.id === params.get("dofus"));
  const derniere = categorie.id === "alignement" ? undefined : disponibles.find((d) => d.id === lireDerniereSerie(categorie.id));
  const dofusBrut = demandee ?? derniere ?? serieParDefaut ?? disponibles[0];
  // Catalogue des séries (cartes avec l'avancée) : demandé par la flèche du titre, ou au premier passage dans la catégorie.
  const vueCatalogue = !estSucces && disponibles.length > 1 && !demandee && (params.get("vue") === "catalogue" || (!derniere && !serieParDefaut));
  const [perso, setPerso] = useState<Personnage | null>(null);
  // Série d'un camp : avec les apprentissages de l'ordre du perso (ou les trois premiers, s'il n'en a pas encore).
  const ordreVu = ordreDe(perso ?? mesPersos.find((p) => p.id === persoId));
  const dofus = useMemo(() => serieDuCamp(dofusBrut, ordreVu), [dofusBrut, ordreVu]);
  const campSerie = campDeLaSerie(dofusBrut.id);
  // Toutes les quêtes d'alignement et d'ordre commencent par « al » : un seul préfixe pour la série et ses ordres.
  const prefixe = campSerie ? PREFIXE_ALIGNEMENT : prefixeDofus(dofusBrut.quetes.map((q) => q.id));
  const setDofus = (d: Dofus) => setParams({ cat: categorie.id, dofus: d.id }, { replace: true });
  const setCategorie = (c: Categorie) => setParams({ cat: c.id }, { replace: true });
  const versCatalogue = () => setParams({ cat: categorie.id, vue: "catalogue" }, { replace: true });
  const vueTactiques = !categorieImposee && params.get("cat") === "tactiques";
  const vueJournalieres = !categorieImposee && params.get("cat") === "journalieres";
  const extras = [
    { nom: "Combats tactiques", actif: vueTactiques, onChoix: () => setParams({ cat: "tactiques" }, { replace: true }) },
    { nom: "Quêtes journalières", actif: vueJournalieres, onChoix: () => setParams({ cat: "journalieres" }, { replace: true }) },
  ];
  useEffect(() => {
    if (!vueCatalogue && !vueTactiques && !vueJournalieres && !estSucces && disponibles.length > 1) noterDerniereSerie(categorie.id, dofusBrut.id);
  }, [vueCatalogue, vueTactiques, vueJournalieres, estSucces, disponibles.length, categorie.id, dofusBrut.id]);
  const [souhaits, setSouhaits] = useState<Set<string>>(new Set());
  const [metiers, setMetiers] = useState<MetierMembre[]>([]);
  const [faites, setFaites] = useState<Set<string>>(new Set());
  // Entraide : qui en est à chaque étape (hors ce personnage), et qui s'est positionné pour aider.
  const [positions, setPositions] = useState<Map<string, AuMemeStade>>(new Map());
  const [aides, setAides] = useState<AideEtape[]>([]);
  const [annuaire, setAnnuaire] = useState<{ persos: Map<string, Personnage>; membres: Map<string, Membre> } | null>(null);
  const [saisieAide, setSaisieAide] = useState<{ queteId: string; note: string } | null>(null);
  const [aideMasse, setAideMasse] = useState(false);
  const [parcoursOuvert, setParcoursOuvert] = useState(false);
  // Alignement : par défaut, seulement les quêtes où l'aide d'un membre est utile (les chaînes font 100 quêtes).
  const [seulementAide, setSeulementAide] = useState(true);
  // Quêtes liées aux donjons des étapes : celles déjà faites par le personnage.
  // Remplies avec toutes les quêtes du perso, au chargement (plus de requête à part).
  const [liees, setLiees] = useState<Set<string>>(new Set());
  function basculerLiee(queteId: string, faite: boolean) {
    if (!persoId) return;
    // Quête d'alignement ou d'ordre liée à un donjon : la fiche du perso suit, comme dans la série du camp.
    const fiche = suitLaFiche(queteId) && perso ? demanderFiche(perso, avecFiche(liees, perso), queteId, !faite, perso.nom, persoId) : undefined;
    if (fiche === false) return;
    touchees.current.add(queteId);
    setLiees((l) => { const n = new Set(l); if (faite) n.add(queteId); else n.delete(queteId); return fiche ? avecFiche(n, fiche) : n; });
    if (fiche && perso) {
      setPerso({ ...perso, ...fiche });
      setFaites((f) => { const n = avecFiche(f, fiche); noterTouchees(f, n); return n; });
    }
    const pid = persoId;
    enregistrer(`quete|${pid}|${queteId}`, async () => {
      if (fiche) await enregistrerFiche(pid, fiche);
      await marquerQuete(pid, queteId, faite);
      if (fiche) void rafraichir();
    }, () => chargerQuetesFaites(pid, TOUS_IDS_LIEES).then(setLiees).catch(() => {}));
  }
  // Succès de donjon visés ou faits par toute la guilde.
  const [succes, setSucces] = useState<SuccesDonjon[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  // Étapes repliées par défaut : seule l'étape en cours est dépliée.
  const [ouvertes, setOuvertes] = useState<Set<string>>(new Set());
  // Quêtes masquées par le filtre « aide utile » qu'on a dépliées d'un appui (par identifiant de quête).
  const [depliees, setDepliees] = useState<Set<string>>(new Set());
  // Séries du site demandées en prérequis (succès ou Dofus à avoir) : une série terminée vaut son succès et son Dofus,
  // affichés en vert. `faites` contient les quêtes du perso de toutes les séries.
  const acquis: Acquis = (genre, nom) => {
    const s = serieQuiDonne(genre, nom, DOFUS);
    if (!s || s.id === dofus.id) return undefined;
    const [fait, total] = avancement(s, faites);
    return total > 0 && fait === total ? true : undefined;
  };

  // Chargement en trois temps.
  // 1. À l'ouverture : le perso, ses quêtes de la série affichée, la guilde, les souhaits et les succès (rapide).
  // 2. En arrière-plan, une fois la page affichée : ses quêtes de toutes les autres séries. Changer de série est alors instantané
  //    (avant, tout était relu à chaque série : liste décochée qui se cochait 2 s plus tard ; puis tout lire d'un coup
  //    à l'ouverture la ralentissait).
  // 3. À chaque série : les quêtes de la guilde dans cette série (« au même stade ») et les aides, gardées en mémoire.
  // Une série dont les quêtes du perso ne sont pas encore là affiche « Chargement… » au lieu d'une liste décochée.
  type LigneQuete = QueteTerminee & { termine_le: string };
  type Base = { guilde: Awaited<ReturnType<typeof chargerGuilde>>; souhaits: Map<string, Set<string>> };
  const [base, setBase] = useState<Base | null>(null);
  const [lignesPerso, setLignesPerso] = useState<LigneQuete[]>([]);
  // Préfixes de séries dont les quêtes du perso sont lues (« * » : toutes).
  const [lus, setLus] = useState<Set<string>>(new Set());
  // Cases cochées ou décochées ici : une lecture arrivée ensuite ne les remet pas comme avant.
  const touchees = useRef(new Set<string>());
  function noterTouchees(avant: Set<string>, apres: Set<string>) {
    for (const id of avant) if (!apres.has(id)) touchees.current.add(id);
    for (const id of apres) if (!avant.has(id)) touchees.current.add(id);
  }
  const integrer = useCallback((cle: string, lignes: LigneQuete[]) => {
    const ajout = (f: Set<string>, garder?: (id: string) => boolean) => {
      const n = new Set(f);
      for (const l of lignes) if (!touchees.current.has(l.quete_id) && (!garder || garder(l.quete_id))) n.add(l.quete_id);
      return n;
    };
    const liees = new Set(TOUS_IDS_LIEES);
    setFaites((f) => ajout(f));
    setLiees((f) => ajout(f, (id) => liees.has(id)));
    setLignesPerso((a) => { const vues = new Set(a.map((l) => l.quete_id)); return [...a, ...lignes.filter((l) => !vues.has(l.quete_id))]; });
    setLus((s) => new Set(s).add(cle));
  }, []);
  const prefixeAffiche = useRef(prefixe);
  prefixeAffiche.current = prefixe;
  const catalogueAffiche = useRef(vueCatalogue);
  catalogueAffiche.current = vueCatalogue;
  const generation = useRef(0);
  const chargerBase = useCallback(async () => {
    const ici = ++generation.current;
    // Catalogue : il montre l'avancée de toutes les séries, on lit donc toutes les quêtes du perso d'emblée.
    const cle = catalogueAffiche.current ? "" : prefixeAffiche.current ?? "";
    setFaites(new Set()); setLiees(new Set()); setLignesPerso([]); setLus(new Set()); touchees.current = new Set();
    try {
      // Les quêtes du perso dès qu'elles arrivent : l'avancée des cartes n'attend pas la guilde ni les succès.
      const quetesPerso = toutesLesQuetes(cle || undefined, persoId);
      quetesPerso.then((l) => { if (ici === generation.current) integrer(cle || "*", l); }).catch(() => {});
      // Tout part en même temps. Les métiers, qui demandent le membre du perso, suivent sans retarder l'affichage.
      const [{ data, error }, , guilde, tousSouhaits, tousSucces] = await Promise.all([
        supabase.from("personnages").select("*").eq("id", persoId).single(),
        quetesPerso,
        chargerGuilde(),
        chargerSouhaits(),
        chargerSucces(),
      ]);
      if (ici !== generation.current) return;
      if (error || !data) throw new Error("Ce personnage n'existe pas ou plus.");
      const p = data as Personnage;
      chargerMetiers(p.membre_id).then(setMetiers).catch(() => {});
      setSucces(tousSucces);
      setAnnuaire({ persos: new Map(guilde.personnages.map((x) => [x.id, x])), membres: guilde.membres as Map<string, Membre> });
      setSouhaits(tousSouhaits.get(p.id) ?? new Set());
      setPerso(p);
      setBase({ guilde, souhaits: tousSouhaits });
      // Les autres séries seulement une fois la page affichée : la lecture ne partage pas la connexion avec celle
      // qui sert à l'affichage (sur téléphone, elle la ralentirait). Déjà lues si on a ouvert le catalogue.
      if (cle) toutesLesQuetes(undefined, persoId).then((l) => { if (ici === generation.current) integrer("*", l); }).catch(() => {});
    } catch (e) {
      setErreur((e as Error).message);
    }
  }, [persoId, integrer]);
  useEffect(() => {
    chargerBase();
  }, [chargerBase]);
  const serieChargee = lus.has("*") || lus.has(prefixe ?? "");
  // Série ouverte avant l'arrivée de toutes les quêtes du perso : on lit tout de suite celles de cette série.
  useEffect(() => {
    if (!base || serieChargee) return;
    const ici = generation.current;
    const cle = prefixe ?? "";
    toutesLesQuetes(cle || undefined, persoId).then((l) => { if (ici === generation.current) integrer(cle || "*", l); }).catch(() => {});
  }, [base, serieChargee, prefixe, persoId, integrer]);

  // Dernière modification affichée à côté du compteur : la case cochée le plus récemment dans cette série, ou le
  // succès dans l'onglet Succès. Un décochage ne laisse pas de trace en base : il ne compte qu'une fois fait ici.
  useEffect(() => {
    if (!base || !perso || !serieChargee) return;
    const ids = new Set(dofus.quetes.map((q) => q.id));
    const dates = estSucces
      ? succes.filter((x) => x.personnage_id === perso.id).map((x) => x.maj_le)
      : lignesPerso.filter((l) => l.termine_le && ids.has(l.quete_id)).map((l) => l.termine_le);
    indiquerDerniereModification(dates.sort().pop() ?? null);
    // Pas à l'arrivée des autres séries : un « Modifié à l'instant » repasserait à une date plus ancienne.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, dofusBrut.id, estSucces, serieChargee]);

  // Quêtes de la guilde et aides, par préfixe de série, gardées pour un retour sur une série déjà vue.
  const [parSerie, setParSerie] = useState<Map<string, { quetes: Map<string, Set<string>>; aides: AideEtape[] }>>(new Map());
  const chargerSerie = useCallback(async (forcer = false) => {
    const cle = prefixe ?? "";
    if (!forcer && parSerie.has(cle)) return;
    try {
      const [quetes, inscriptions] = await Promise.all([chargerQuetes(prefixe), chargerAides(prefixe)]);
      setParSerie((m) => new Map(m).set(cle, { quetes, aides: inscriptions }));
    } catch {
      // Sans ces données, la série s'affiche quand même (sans « au même stade » ni aides).
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefixe]);
  useEffect(() => {
    chargerSerie();
  }, [chargerSerie]);
  const donneesSerie = parSerie.get(prefixe ?? "");
  useEffect(() => {
    setAides(donneesSerie?.aides ?? []);
  }, [donneesSerie]);
  /** Change les aides de la série affichée (et celles gardées pour y revenir). */
  const majAides = (f: (a: AideEtape[]) => AideEtape[]) => setParSerie((m) => {
    const cle = prefixe ?? "";
    const d = m.get(cle);
    return d ? new Map(m).set(cle, { ...d, aides: f(d.aides) }) : m;
  });

  // Qui d'autre en est à la même quête ? Seulement ceux qui ont commencé cette série ou cherchent un groupe pour la
  // commencer : sinon, à la première quête, toute la guilde s'afficherait.
  useEffect(() => {
    if (!base || !donneesSerie) { setPositions(new Map()); return; }
    const { guilde, souhaits: tousSouhaits } = base;
    const quetes = donneesSerie.quetes;
    const concerne = (id: string) => quetes.has(id) || (tousSouhaits.get(id)?.has(dofusBrut.id) ?? false);
    const parEtape = new Map<string, AuMemeStade>();
    for (const x of guilde.personnages) {
      if (x.id === persoId || !concerne(x.id)) continue;
      // Série d'un camp : seulement les persos de ce camp, chacun avec les apprentissages de son ordre.
      if (campSerie && campDe(x) !== campSerie) continue;
      const serieX = campSerie ? serieDuCamp(dofusBrut, ordreDe(x)) : dofusBrut;
      const q = serieX.quetes[etapeActuelle(serieX, quetes.get(x.id) ?? new Set())];
      if (!q) continue; // série terminée
      if (!parEtape.has(q.id)) parEtape.set(q.id, []);
      parEtape.get(q.id)!.push({ perso: x, dispo: estDispo(guilde.membres.get(x.membre_id) as Membre | undefined, x.id) });
    }
    setPositions(parEtape);
    // La série brute, pas celle avec l'ordre : choisir son ordre en cochant ne recalcule pas tout.
  }, [base, donneesSerie, dofusBrut, campSerie, persoId]);

  // Quand l'étape en cours change (chargement, quête cochée, autre Dofus), on la déplie.
  // Pas avant le chargement : sans quêtes cochées, la première étape s'ouvrait aussi.
  const charge = perso !== null;
  // Série de l'autre camp : aucune étape « en cours » (le perso ne peut pas la faire).
  const verrouillee = !!campSerie && !!campDe(perso) && campDe(perso) !== campSerie;
  useEffect(() => {
    if (!charge || verrouillee || !serieChargee) return;
    const courante = dofus.quetes[etapeActuelle(dofus, faites)];
    if (courante) setOuvertes((o) => (o.has(courante.id) ? o : new Set([...o, courante.id])));
  }, [dofus, faites, charge, verrouillee, serieChargee]);

  // Arrivé depuis un profil (?dofus=…) : on amène directement à l'étape en cours.
  useEffect(() => {
    if (!perso || !params.get("dofus")) return;
    // ?etape=… (liens du parcours optimisé) : on ouvre et on amène à cette étape ; sinon à l'étape en cours.
    const demandee = params.get("etape");
    const cible = (demandee && dofus.quetes.find((q) => q.id === demandee)) || (verrouillee ? undefined : dofus.quetes[etapeActuelle(dofus, faites)]);
    if (demandee && cible) setOuvertes((o) => new Set([...o, cible.id]));
    if (cible) setTimeout(() => document.getElementById(`etape-${cible.id}`)?.scrollIntoView({ block: "center" }), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perso?.id, dofus.id]);

  // Étapes consécutives qu'on peut faire dans n'importe quel ordre : aucune ne dépend d'une autre du groupe.
  const groupesLibres = useMemo(() => {
    const res = new Map<number, { debut: boolean; libelle: string }>();
    const qs = dofus.quetes;
    let courant: number[] = [0];
    const fermer = () => {
      if (courant.length < 2) return;
      // Numéros affichés : position dans la liste, ou numéro de la quête (alignement, où des quêtes s'intercalent).
      const numeros = courant.map((k) => (qs.some((q) => q.numero !== undefined) ? qs[k].numero : k + 1));
      const libelle = numeros.every((x) => x !== undefined) ? `Étapes ${numeros[0]} à ${numeros[numeros.length - 1]}` : `Ces ${courant.length} étapes`;
      courant.forEach((k, n) => res.set(k, { debut: n === 0, libelle }));
    };
    for (let k = 1; k < qs.length; k++) {
      // Apprentissage d'ordre : il demande le niveau d'alignement atteint par la quête d'avant (pas un lien de quête).
      if (qs[k].rangOrdre) { fermer(); courant = []; continue; }
      const libre = courant.length > 0 && courant.every((j) => !ancetres(qs[k].id).has(qs[j].id) && !ancetres(qs[j].id).has(qs[k].id));
      if (libre) courant.push(k);
      else { fermer(); courant = [k]; }
    }
    fermer();
    return res;
  }, [dofus]);

  if (ancienLienSucces) return <Navigate to="/donjons?onglet=succes" replace />;
  if (erreur) return <main className="page"><p className="erreur" role="alert">{erreur}</p></main>;

  // Avancée du perso dans une série (catalogue, liste déroulante du titre) : null tant que ses quêtes ne sont pas lues.
  // Le perso lui-même peut manquer encore (catalogue affiché tout de suite) : seul l'alignement en a besoin (son camp).
  const persoConnu = perso ?? mesPersos.find((p) => p.id === persoId) ?? null;
  // Titre de la page : « Quêtes de <perso> », puis le choix du perso à regarder (les siens d'abord, puis la guilde ;
  // la liste complète arrive avec l'annuaire). On garde la catégorie et la série ouvertes en changeant de perso.
  const titrePage = (
    <div className="titre-page">
      <h1>{persoConnu ? `Quêtes de ${persoConnu.nom}` : "Quêtes"}</h1>
      {persoConnu && (
        <ChoixPersonnage persos={annuaire ? [...annuaire.persos.values()] : mesPersos} membres={annuaire?.membres ?? new Map()}
          valeur={persoConnu} moiId={moi?.id}
          onChoix={(p) => naviguer(`/quetes/${p.id}${params.toString() ? `?${params}` : ""}`)} />
      )}
    </div>
  );
  const progresDe = (d: Dofus): Progres => {
    const camp = campDeLaSerie(d.id);
    if (!lus.has("*") && !lus.has((camp ? PREFIXE_ALIGNEMENT : prefixeDofus(d.quetes.map((q) => q.id))) ?? "")) return null;
    if (camp && !perso) return null;
    const campDuPerso = perso ? campDe(perso) : undefined;
    if (camp && campDuPerso && camp !== campDuPerso) return "autre-camp";
    const [fait, total] = avancement(camp ? serieDuCamp(d, ordreVu) : d, faites);
    return { fait, total };
  };
  const choisirSerie = (d: Dofus) => { setDofus(d); setAideMasse(false); window.scrollTo({ top: 0 }); };

  // Catalogue : affiché tout de suite (la liste des séries ne dépend de rien), chaque carte attend ses quêtes.
  if (vueCatalogue) {
    const avancees = disponibles.map(progresDe);
    const finies = avancees.filter((p) => p && p !== "autre-camp" && p.total > 0 && p.fait === p.total).length;
    // Kaliptus : pas de quête, il suffit de finir le donjon du Skeunk (succès « Vaincre » coché = obtenu).
    const kaliptusObtenu = succes.some((x) => x.personnage_id === persoId && x.succes_id === "ach:69" && x.statut === "fait");
    return (
      <main className="page">
        {titrePage}
        {!categorieImposee && <BarreCategories actif={categorie} onChoix={setCategorie} exclure={["succes"]} extras={extras} />}
        <div className="entete">
          <div>
            <h2 className="titre-section">{categorie.estDofus ? "Dofus" : categorie.nom}</h2>
            <p className="discret">
              {disponibles.length} {categorie.estDofus ? "Dofus" : "séries"}
              {avancees.every((p) => p !== null) && ` · ${finies} ${categorie.estDofus ? `obtenu${finies > 1 ? "s" : ""}` : `terminée${finies > 1 ? "s" : ""}`}`}
            </p>
          </div>
        </div>
        <CatalogueSeries
          series={disponibles}
          progres={progresDe}
          estDofus={categorie.estDofus}
          onChoix={choisirSerie}
          fin={categorie.estDofus && (
            <CarteSerie serie={{ nom: "Kaliptus", couleur: "#94bc7c", accent: "#f6f6ac", image: "/icones/dofus/kaliptus.webp" }} estDofus lien="/donjons?onglet=succes&recherche=Skeunk"
              detail="Finir le donjon du Skeunk · 6 à 30 PP" progres={kaliptusObtenu ? { fait: 1, total: 1 } : undefined} />
          )}
        />
      </main>
    );
  }

  if (!perso) return <Chargement />;

  const modifiable = perso.membre_id === moi?.id;
  // Série de l'autre camp : rien à cocher, on peut seulement décocher. Un neutre peut cocher : il rejoint le camp
  // (après confirmation, voir lib/alignement).
  const campPerso = campDe(perso);
  const autreCamp = !!campSerie && !!campPerso && campSerie !== campPerso;
  const etape = etapeActuelle(dofus, faites);
  const [terminees, total] = avancement(dofus, faites);

  async function validerAide() {
    if (!saisieAide || !perso) return;
    try {
      await proposerAide(perso.id, saisieAide.queteId, saisieAide.note);
      { const a = await chargerAides(prefixe); majAides(() => a); }
      setSaisieAide(null);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  /** Affiche tout de suite le nouvel état des succès, avant la réponse du serveur. */
  function afficherSucces(pid: string, ids: string[], fait: boolean) {
    const maj_le = new Date().toISOString();
    setSucces((liste) => {
      const sans = liste.filter((x) => !(x.personnage_id === pid && ids.includes(x.succes_id)));
      return fait ? [...sans, ...ids.map((succes_id) => ({ personnage_id: pid, succes_id, statut: "fait" as const, maj_le }))] : sans;
    });
  }

  /** Échec : on recharge ce qui est vraiment enregistré. */
  const rechargerSucces = async () => setSucces(await chargerSucces());

  /** Clic sur un succès : à faire ↔ fait. Un succès pas encore fait est un succès qu'on souhaite faire. */
  function basculerSucces(succesId: string, personnageId?: string) {
    if (!perso) return;
    const pid = personnageId ?? perso.id;
    const fait = !succes.some((x) => x.personnage_id === pid && x.succes_id === succesId && x.statut === "fait");
    afficherSucces(pid, [succesId], fait);
    enregistrer(`succes|${pid}|${succesId}`, () => definirSucces(pid, succesId, fait ? "fait" : null), rechargerSucces);
  }

  /** « Tout cocher » sur un donjon, ou toutes les victoires affichées. */
  function succesPlusieurs(ids: string[], fait: boolean, personnageId?: string) {
    if (!perso) return;
    const pid = personnageId ?? perso.id;
    afficherSucces(pid, ids, fait);
    enregistrer(`succes|${pid}|${ids.join(",")}`, () => definirSuccesPlusieurs(pid, ids, fait), rechargerSucces, "file");
  }

  async function retirerMonAide(queteId: string) {
    if (!perso) return;
    try {
      await retirerAide(perso.id, queteId);
      majAides((a) => a.filter((x) => !(x.personnage_id === perso.id && x.quete_id === queteId)));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  /** Coche ou décoche une quête, avec ses étapes précédentes ou suivantes (affichage immédiat, envois dans l'ordre). */
  function basculer(queteId: string) {
    if (!modifiable || !perso || (autreCamp && !faites.has(queteId))) return;
    const fait = faites.has(queteId);
    // Quêtes d'alignement et d'ordre : la fiche du perso suit (niveau, ordre, rang), après confirmation si besoin.
    const fiche = campSerie || suitLaFiche(queteId) ? demanderFiche(perso, faites, queteId, fait, perso.nom, persoId) : undefined;
    if (fiche === false) return;
    // Un neutre ne coche rien dans une série de camp sans la rejoindre.
    if (campSerie && !campPerso && !fiche && !fait) return;
    const suivant = avecFiche(fait ? decocher(faites, queteId) : cocher(faites, queteId), fiche ?? perso);
    const ajouts = [...suivant].filter((q) => !faites.has(q));
    const retraits = [...faites].filter((q) => !suivant.has(q));
    noterTouchees(faites, suivant);
    setFaites(suivant);
    if (fiche) setPerso({ ...perso, ...fiche });
    const pid = persoId;
    enregistrer(`quetes|${pid}`, async () => {
      // Fiche, cases ajoutées et cases retirées partent ensemble (un seul aller-retour au lieu de trois).
      // Les quêtes qui suivent la fiche sont aussi enregistrées : leur date sert à l'activité du tableau de bord.
      const envois: PromiseLike<{ error: unknown }>[] = [];
      if (ajouts.length) envois.push(supabase.from("quetes_terminees").upsert(ajouts.map((q) => ({ personnage_id: pid, quete_id: q }))));
      if (retraits.length) envois.push(supabase.from("quetes_terminees").delete().eq("personnage_id", pid).in("quete_id", retraits));
      const [, ...reponses] = await Promise.all([fiche ? enregistrerFiche(pid, fiche) : Promise.resolve(), ...envois]);
      for (const r of reponses) if (r.error) throw r.error;
      if (fiche) void rafraichir();
    }, async () => {
      const f = (await chargerFiches(pid)).get(pid);
      if (f) setPerso((p) => (p ? { ...p, ...f } : p));
      // Échec : la base fait foi, pour toutes les séries.
      touchees.current = new Set();
      setFaites((await chargerQuetes(undefined, pid)).get(pid) ?? new Set());
      setLus((s) => new Set(s).add("*"));
    }, "file");
  }

  const basculerOuverture = (id: string) =>
    setOuvertes((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const commence = dofus.quetes.some((q) => faites.has(q.id));

  async function basculerSouhait() {
    if (!modifiable) return;
    const avait = souhaits.has(dofus.id);
    const suivant = new Set(souhaits);
    if (avait) suivant.delete(dofus.id);
    else suivant.add(dofus.id);
    setSouhaits(suivant);
    const { error } = avait
      ? await supabase.from("dofus_souhaites").delete().eq("personnage_id", persoId).eq("dofus_id", dofus.id)
      : await supabase.from("dofus_souhaites").insert({ personnage_id: persoId, dofus_id: dofus.id });
    if (error) {
      setSouhaits(souhaits);
      setErreur("Ton choix n'a pas été enregistré : " + error.message);
    }
  }

  const filtrable = !!dofus.filtreAide;
  const optimisation = dofus.id === "glaces" ? OPTIMISATION_GLACES : undefined;
  const filtreAide = filtrable && seulementAide;
  const guideDpln = (dofus.sources ?? []).find((src) => src.url.includes("dofuspourlesnoobs.com"))?.url;

  if (estSucces) {
    const reussis = succes.filter((x) => x.personnage_id === perso.id && x.statut === "fait").length;
    return (
      <main className="page">
        <div className="entete">
          <div>
            {/* La page Donjons porte déjà le titre « Donjons » : on ne le répète pas. */}
            {!modifiable && <h2>Succès de {perso.nom}</h2>}
            <p className="discret">Une ligne par boss, une case par succès, d'après les données du jeu.</p>
          </div>
          <div className="progression-globale">
            <span><strong className="vert">{reussis}</strong> / {TOTAL_SUCCES} réussis</span>
            <EtatEnregistrement />
            <div className="barre barre--large" aria-hidden="true"><div style={{ width: `${(reussis / TOTAL_SUCCES) * 100}%` }} /></div>
          </div>
        </div>
        {!categorieImposee && <BarreCategories actif={categorie} onChoix={setCategorie} exclure={["succes"]} />}
        <TableauSucces
          perso={perso}
          modifiable={modifiable}
          succes={succes}
          persos={annuaire?.persos ?? new Map()}
          membres={annuaire?.membres ?? new Map()}
          onBasculer={(id, pid) => basculerSucces(id, pid)}
          onPlusieurs={(ids, fait, pid) => succesPlusieurs(ids, fait, pid)}
          moiMembreId={moi?.id}
        />
      </main>
    );
  }

  if (vueJournalieres) {
    return (
      <main className="page">
        {titrePage}
        <BarreCategories actif={categorie} onChoix={setCategorie} exclure={["succes"]} extras={extras} />
        <div className="entete">
          <div>
            <h2 className="titre-section">Quêtes journalières</h2>
          </div>
        </div>
        <QuetesRepetables niveau={perso.niveau} nomPerso={perso.nom} />
      </main>
    );
  }
  if (vueTactiques) {
    return (
      <main className="page">
        {titrePage}
        <BarreCategories actif={categorie} onChoix={setCategorie} exclure={["succes"]} extras={extras} />
        <div className="entete">
          <div>
            <h2 className="titre-section">Combats tactiques</h2>
            <p className="discret">Les strats des combats tactiques des quêtes, par Dofus.</p>
          </div>
        </div>
        <ListeCombatsTactiques />
      </main>
    );
  }

  // Étape vers laquelle renvoie le bouton flottant : celle en cours, ou la dernière si la série est finie.
  const etapeCible = autreCamp ? undefined : dofus.quetes[etape] ?? dofus.quetes[dofus.quetes.length - 1];
  const allerA = (id: string) => {
    setOuvertes((o) => (o.has(id) ? o : new Set([...o, id])));
    setTimeout(() => document.getElementById(`etape-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  return (
    <main className="page">
      <span id="haut-des-quetes" />
      {titrePage}
      {!categorieImposee && <BarreCategories actif={categorie} onChoix={setCategorie} exclure={["succes"]} extras={extras} />}
      <div className="entete">
        <div>
          <div className="serie-entete">
            {disponibles.length > 1 && (
              <button type="button" className="serie-entete__retour" onClick={versCatalogue}
                aria-label={categorie.estDofus ? "Tous les Dofus" : `Toutes les séries : ${categorie.nom}`} title={categorie.estDofus ? "Tous les Dofus" : "Toutes les séries"}>←</button>
            )}
            <span className="serie-entete__titre">
              {categorie.estDofus && <Oeuf serie={dofusBrut} taille={32} />}
              <h2 className="titre-section">{titreSerie(categorie, dofus)}</h2>
              {disponibles.length > 1 && (
                <ChoixSerie series={disponibles} actif={dofusBrut} progres={progresDe} estDofus={categorie.estDofus} onChoix={choisirSerie}
                  libelle={categorie.estDofus ? "Changer de Dofus" : "Changer de série"} />
              )}
            </span>
          </div>
          <p className="discret">
            {dofus.succes && <>Succès « {dofus.succes} », </>}{total} {dofus.unite ?? "quêtes"}
            {(() => {
              // Apprentissages d'ordre (série d'un camp) comptés à part des quêtes facultatives.
              const facultatives = dofus.quetes.filter((q) => q.facultative && !q.rangOrdre).length;
              // L'ordre affiché est celui de la liste (l'ordre du perso n'apparaît pas dans la série de l'autre camp).
              const ordres = new Set(dofus.quetes.flatMap((q) => (q.rangOrdre ? [q.rangOrdre.ordre] : [])));
              const ordre = !ordres.size ? "" : ordres.size === 1 ? `les 5 apprentissages de l'ordre ${[...ordres][0]}` : "le premier apprentissage d'ordre au choix";
              const extras = [facultatives ? `${facultatives} facultative${facultatives > 1 ? "s" : ""}` : "", ordre].filter(Boolean);
              return extras.length ? ` (+ ${extras.join(", + ")})` : "";
            })()}
          </p>
        </div>

        <div className="progression-globale">
          {/* Série de l'autre camp : pas de « 0 / 100 », qui laisserait croire que le perso n'a pas avancé alors qu'il ne
              peut pas. La condition non respectée est dite juste au-dessus de la liste. */}
          {!autreCamp && <span><strong className="vert">{serieChargee ? terminees : "…"}</strong> / {total} terminées</span>}
          <EtatEnregistrement />
          {!autreCamp && <div className="barre barre--large" aria-hidden="true"><div style={{ width: `${(terminees / total) * 100}%` }} /></div>}
        </div>
      </div>


      {filtrable && (
        <label className="case filtre-aide">
          <input type="checkbox" checked={seulementAide} onChange={() => { if (!seulementAide) setDepliees(new Set()); setSeulementAide(!seulementAide); }} />
          Seulement les quêtes où l'aide d'un membre est utile ({dofus.quetes.filter((q) => q.aide).length} sur {dofus.quetes.length})
        </label>
      )}
      {(optimisation || (modifiable && !aideMasse)) && (
        <div className="aide-masse__ouvrir">
          {optimisation && <button type="button" className="bouton bouton--icone" onClick={() => setParcoursOuvert(true)}><span aria-hidden="true">⚡</span>Parcours optimisé</button>}
          {modifiable && !aideMasse && <button type="button" className="bouton bouton--icone" onClick={() => setAideMasse(true)}><span aria-hidden="true">🤝</span>Proposer son aide</button>}
          {modifiable && !aideMasse && <span className="discret">Indiquer d'un coup toutes les étapes où {perso.nom} peut aider.</span>}
        </div>
      )}
      {optimisation && parcoursOuvert && (
        <Fenetre titre="Parcours optimisé" onFermer={() => setParcoursOuvert(false)} large>
          <ParcoursOptimise opti={optimisation} dofus={dofus} faites={faites} persoId={perso.id} modifiable={modifiable}
            onBasculerSerie={(id) => basculer(id)}
            onAller={(id) => {
              setParcoursOuvert(false);
              setOuvertes((o) => new Set([...o, id]));
              setTimeout(() => document.getElementById(`etape-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
            }} />
        </Fenetre>
      )}
      {modifiable && aideMasse && (
        <AideEnMasse
          key={dofus.id}
          serie={dofus}
          personnageId={perso.id}
          nomPerso={perso.nom}
          aides={aides}
          onAnnuler={() => setAideMasse(false)}
          onFini={async () => {
            { const a = await chargerAides(prefixe); majAides(() => a); }
            setAideMasse(false);
          }}
        />
      )}

      {/* Série de l'autre camp : pas de recherche de groupe (sauf pour retirer une ancienne demande). */}
      {!commence && (modifiable || souhaits.has(dofus.id)) && (!autreCamp || souhaits.has(dofus.id)) && (
        <label className="case souhait">
          <input type="checkbox" checked={souhaits.has(dofus.id)} disabled={!modifiable} onChange={basculerSouhait} />
          <strong>Je cherche un groupe pour commencer {categorie.estDofus ? "ce Dofus" : "cette série"}</strong>
        </label>
      )}

      {dofus.avertissement && <p className="encart encart--avertissement">{dofus.avertissement}</p>}

      {(guideDpln || (dofus.liens ?? []).length > 0) && (
        <p className="discret">
          {guideDpln && <><a href={guideDpln} target="_blank" rel="noreferrer">Guide complet sur Dofus pour les Noobs</a>. </>}
          {(dofus.liens ?? []).map((l) => (
            <span key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.nom}</a> : {l.description}. </span>
          ))}
        </p>
      )}

      {(dofus.notes ?? []).length > 0 && (
        <p className="encart">
          <strong>À prévoir :</strong> {dofus.notes!.join(". ")}.
        </p>
      )}

      {autreCamp && (
        <p className="encart encart--avertissement encart--condition" role="note">
          <strong>Condition non respectée : être {campSerie === "Brâkmar" ? "brâkmarien" : "bontarien"}.</strong>{" "}
          {perso.nom || "Ce personnage"} ne peut pas faire ces quêtes, mais peut toujours aider un membre de ce camp.
        </p>
      )}
      {campSerie && !campPerso && modifiable && (
        <p className="encart" role="note">
          {perso.nom || "Ce personnage"} est neutre : cocher une quête de cette série lui fait rejoindre {campSerie} sur sa fiche.
        </p>
      )}
      {campSerie && campPerso === campSerie && !ordreVu && modifiable && (
        <p className="encart" role="note">
          Pas encore d'ordre : après la quête 20, coche l'apprentissage de l'ordre que tu rejoins, il s'ajoute à la fiche de {perso.nom || "ce personnage"}.
        </p>
      )}
      <NavigationFlottante
        etape={etapeCible && { libelle: etape < dofus.quetes.length ? "Étape en cours" : "Dernière étape", aller: () => allerA(etapeCible.id) }}
      />
      {!serieChargee ? <Squelette lignes={5} hauteur={58} texte="Chargement des quêtes…" /> : (
      <ol className="liste-quetes" id="liste-des-quetes">
        {dofus.quetes.map((q, i) => {
          const masqueeBrute = (k: number) => {
            const x = dofus.quetes[k];
            return !!x && filtreAide && !x.aide && k !== etape && !x.rangOrdre;
          };
          const masquee = (k: number) => masqueeBrute(k) && !depliees.has(dofus.quetes[k].id);
          const depliee = (k: number) => masqueeBrute(k) && depliees.has(dofus.quetes[k].id);
          // « 3 quêtes en solo (66 à 68) et 2 facultatives » : les facultatives sans numéro (alignement) comptées à part.
          const decrire = (debut: number, fin: number) => {
            const suite = dofus.quetes.slice(debut, fin + 1);
            const avecNumero = dofus.quetes.some((x) => x.numero !== undefined);
            const numerotees = suite.map((x, k) => (avecNumero ? x.numero : debut + k + 1)).filter((n) => n !== undefined);
            const sansNumero = suite.length - numerotees.length;
            const nbNum = numerotees.length, premier = numerotees[0], dernier = numerotees[nbNum - 1];
            const lesquelles = nbNum === 0 ? "" : nbNum === 1 ? ` (${premier})` : nbNum === 2 ? ` (${premier} et ${dernier})` : ` (${premier} à ${dernier})`;
            const libelle = nbNum === 0
              ? `${sansNumero} quête${sansNumero > 1 ? "s" : ""} facultative${sansNumero > 1 ? "s" : ""} en solo`
              : `${nbNum} quête${nbNum > 1 ? "s" : ""} en solo${lesquelles}${sansNumero ? ` et ${sansNumero} facultative${sansNumero > 1 ? "s" : ""}` : ""}`;
            const finies = suite.filter((x) => faites.has(x.id)).length;
            const etat = finies === 0 ? "" : finies === suite.length ? (suite.length > 1 ? "toutes faites" : "faite") : `${finies} faite${finies > 1 ? "s" : ""}`;
            return { suite, libelle, etat };
          };
          // Quête sans aide utile masquée (sauf l'étape en cours, pour savoir où on en est ; apprentissages d'ordre toujours
          // visibles). Chaque suite de quêtes masquées laisse une ligne fine (▸) qui dit combien et lesquelles et les déplie ;
          // dépliées, une ligne (▾) au-dessus les replie. Avant, elles disparaissaient sans trace (la 77 restait introuvable
          // tant que la 76 n'était pas faite).
          if (masquee(i)) {
            if (masquee(i - 1)) return null;
            let fin = i;
            while (masquee(fin + 1)) fin++;
            const { suite, libelle, etat } = decrire(i, fin);
            return (
              <li key={`masquees-${q.id}`} className="quetes-masquees">
                <button type="button" aria-expanded="false" onClick={() => setDepliees((d) => new Set([...d, ...suite.map((x) => x.id)]))}
                  aria-label={`Afficher : ${libelle}, où l'aide d'un membre n'est pas utile`}>
                  <span aria-hidden="true">▸</span> {libelle}
                  {etat && <span className="quetes-masquees__faites"> · {etat}</span>}
                </button>
              </li>
            );
          }
          let repli: React.ReactNode = null;
          if (depliee(i) && !depliee(i - 1)) {
            let fin = i;
            while (depliee(fin + 1)) fin++;
            const { suite, libelle, etat } = decrire(i, fin);
            repli = (
              <li className="quetes-masquees quetes-masquees--ouvertes">
                <button type="button" aria-expanded="true" onClick={() => setDepliees((d) => { const n = new Set(d); for (const x of suite) n.delete(x.id); return n; })}
                  aria-label={`Masquer : ${libelle}`}>
                  <span aria-hidden="true">▾</span> {libelle}
                  {etat && <span className="quetes-masquees__faites"> · {etat}</span>}
                </button>
              </li>
            );
          }
          const groupe = groupesLibres.get(i);
          const fait = faites.has(q.id);
          const actuelle = i === etape && !autreCamp;
          // Autre camp : une croix à la place de la case, et la carte grisée (elle s'ouvre toujours, pour lire).
          const bloquee = autreCamp && !fait;
          const prerequis = regrouperPrerequis(q.prerequis.map((p) => evaluerPrerequis(p, perso, metiers, acquis)).filter((x): x is EtatPrerequis => x !== null));
          const ouverte = ouvertes.has(q.id);
          const aidesEtape = aides.filter((a) => a.quete_id === q.id);
          const ici = positions.get(q.id) ?? [];
          const jAide = aidesEtape.some((a) => a.personnage_id === perso.id);
          const donjon = donjonDeLEtape(q.id);
          const aDuDetail = q.contenu.length > 0 || prerequis.length > 0 || (q.deroule ?? []).length === 1 || (q.fins ?? []).length > 0 || ici.length > 0 || aidesEtape.length > 0 || modifiable;
          // Étape indépendante : aucune étape suivante n'en dépend, donc cocher une étape plus loin ne la coche pas.
          const independante = !q.rangOrdre && i < dofus.quetes.length - 1 && !dofus.quetes.slice(i + 1).some((s) => ancetres(s.id).has(q.id));
          const manque = prerequis.some((p) => p.etat === "manque");
          return (
            <Fragment key={q.id}>
            {repli}
            {groupe?.debut && (
              <li className="quete-groupe" aria-hidden="false">
                ⇄ {groupe.libelle} : dans n'importe quel ordre
              </li>
            )}
            <li
              id={`etape-${q.id}`}
              className={`quete ${fait ? "quete--faite" : ""} ${actuelle ? "quete--actuelle" : ""} ${aDuDetail ? "quete--cliquable" : ""} ${independante ? "quete--independante" : ""} ${groupe ? "quete--libre" : ""} ${bloquee ? "quete--bloquee" : ""} ${dofus.unite === "boss" ? "quete--boss" : ""}`}
              onClick={(e) => aDuDetail && clicSurCarte(e, () => basculerOuverture(q.id))}
            >
              {/* La case valide l'étape ; le reste de la carte l'ouvre ou la replie. */}
              {bloquee ? (
                <span className="quetes-liees__croix quete__croix" role="img" aria-label={`Réservée aux ${campSerie === "Brâkmar" ? "Brâkmariens" : "Bontariens"} : ${q.nom}`}
                  title={`Réservée aux ${campSerie === "Brâkmar" ? "Brâkmariens" : "Bontariens"} : ${perso.nom || "ce personnage"} ne peut pas la faire.`}>✗</span>
              ) : (
                <input
                  type="checkbox"
                  id={q.id}
                  checked={fait}
                  disabled={!modifiable}
                  onChange={() => basculer(q.id)}
                  aria-label={`${fait ? "Décocher" : "Terminer"} : ${q.nom}`}
                />
              )}
              <div className="quete__corps">
                <div className={`quete__titre ${dofus.unite === "boss" ? "quete__titre--ligne" : ""}`}>
                  {dofus.unite === "boss" && (() => {
                    const dj = donjonDuBoss(q.nom);
                    return dj ? <IconeDonjon fichier={dj.icone} taille={30} titre={dj.boss} /> : null;
                  })()}
                  <span className="quete__nom" title={q.nom}>{q.rangOrdre ? "" : q.numero === undefined && q.facultative && dofus.quetes.some((x) => x.numero !== undefined) ? "· " : `${q.numero ?? i + 1}. `}{q.nom}</span>
                  {q.rangOrdre && <span className="badge badge--ordre" title="Apprentissage d'ordre : le rang de la fiche le coche">{q.rangOrdre.ordre} · rang {q.rangOrdre.rang}</span>}
                  {q.theme && <span className="etiquette etiquette--theme" title="Succès du jeu qui regroupe cette quête">{q.theme}</span>}
                  {indicateurs(q).map((x) => {
                    // « 🏰 Château Ensablé [13,-28] » : le nom peut passer à la ligne, jamais les coordonnées.
                    const m = x.texte.match(/^(.*?)\s*(\[[^\]]*\])$/);
                    return (
                      <span key={x.texte} className={`etiquette ${x.classe}`} title={x.bulle}>
                        {m ? <>{m[1]} <span className="sans-coupure">{m[2]}</span></> : x.texte}
                      </span>
                    );
                  })}
                  {(categorie.id === "frigost" || dofus.id === "glaces") && astuceDe(OPTIMISATION_GLACES, q.nom) && (
                    <span className="quete__astuce" title="Astuce du parcours optimisé du Dofus des Glaces">💡 {astuceDe(OPTIMISATION_GLACES, q.nom)}</span>
                  )}
                  {independante && (
                    <span className="etiquette etiquette--independante etat" tabIndex={0}>
                      À cocher à part
                      <span role="tooltip" className="etat__bulle">Étape indépendante : les étapes suivantes n'en dépendent pas, donc les cocher ne la coche pas. Coche-la quand tu l'as faite.</span>
                    </span>
                  )}
                  <span className="discret quete__niv" title={q.niveauQuete !== undefined ? "Niveau du donjon" : "Niveau conseillé"}>niv. {q.niveauConseille}</span>
                  {actuelle && <span className="badge badge--or">Étape actuelle</span>}
                  {q.facultative && !q.rangOrdre && <span className="badge">Facultative</span>}
                  {aidesEtape.length > 0 && (
                    <span className="badge badge--aide" title="Personnages qui peuvent aider sur cette étape">🤝 {aidesEtape.length}</span>
                  )}
                  {!ouverte && manque && <span className="badge badge--alerte">Prérequis manquant</span>}
                  {aDuDetail && (
                    <button
                      type="button"
                      className={`quete__deplier ${ouverte ? "quete__deplier--ouvert" : ""}`}
                      aria-expanded={ouverte}
                      aria-controls={`detail-${q.id}`}
                      aria-label={`${ouverte ? "Replier" : "Déplier"} ${q.nom}`}
                      onClick={() => basculerOuverture(q.id)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                    </button>
                  )}
                </div>
                {ouverte && (
                <div id={`detail-${q.id}`} className="quete__detail">
                <div className="etiquettes">
                  {q.contenu.map((c, j) => <Etiquette key={j} contenu={c} quete={q} />)}
                </div>
                {/* Objectif écrit du jeu, seulement quand il n'y en a qu'un (le déroulé complet a été retiré). */}
                {(q.deroule ?? []).length === 1 && <p className="quete__objectif discret-taille">Objectif : {q.deroule![0]}</p>}
                {(q.fins ?? []).length > 0 && (
                  <div className="quete__fins">
                    <p className="discret-taille">La quête se termine par l'une de ces quêtes, selon ce que vous faites (une seule se lance) :</p>
                    <ul>{q.fins!.map((f) => <li key={f.nom}><strong>{f.nom}</strong>{f.detail && <span className="discret-taille"> : {f.detail}</span>}</li>)}</ul>
                  </div>
                )}
                {donjon && (() => {
                  const dj = donjonDuBoss(q.nom);
                  if (!dj) return null;
                  return (
                    <div className="succes-donjon">
                      <IconeDonjon fichier={dj.icone} titre={`Succès du donjon : ${dj.nom}`} />
                      {dj.succes.map((sx) => (
                        <BoutonDefi
                          key={sx.id}
                          libelle={sx.libelle}
                          description={sx.description}
                          points={sx.points}
                          icone={sx.icone}
                          image={sx.icone ? undefined : imageDonjon(dj.icone)}
                          fait={succes.some((x) => x.personnage_id === perso.id && x.succes_id === sx.id && x.statut === "fait")}
                          faitPar={succes.filter((x) => x.succes_id === sx.id && x.statut === "fait").map((x) => annuaire?.persos.get(x.personnage_id)?.nom ?? "?")}
                          modifiable={modifiable}
                          onBasculer={() => basculerSucces(sx.id)}
                        />
                      ))}
                    </div>
                  );
                })()}
                {(() => {
                  // Quêtes liées au donjon de cette étape, à cocher (partagées avec la catégorie Donjons).
                  const nomDonjon = donjonDuBoss(q.nom)?.nom;
                  return nomDonjon && quetesLiees(nomDonjon).length > 0 ? (
                    <QuetesLiees donjon={nomDonjon} faites={new Set([...liees, ...faites])} modifiable={modifiable}
                      boss={donjonDuBoss(q.nom)?.boss} bossVaincu={dofus.unite === "boss" ? faites.has(q.id) : null} alignement={perso.alignement}
                      onBasculer={(id, faite) => (dofus.quetes.some((x) => x.id === id) ? basculer(id) : basculerLiee(id, faite))} />
                  ) : null;
                })()}
                {(() => {
                  const dj = donjonDuBoss(q.nom);
                  const guide = guideDuDonjon(dj?.nom, dj?.boss ?? q.nom)
                    ?? q.contenu.map((c) => (c.type === "donjon" ? guideDuDonjon(c.nom) : undefined)).find((g) => !!g);
                  return donjon || guide ? (
                    <div className="donjon-liens">
                      {guide && <Link to={lienGuide(guide)}>Mécaniques du boss</Link>}
                      {donjon && <a href={`${SITE_DPLN}${donjon.page}`} target="_blank" rel="noreferrer">Guide du donjon</a>}
                    </div>
                  ) : null;
                })()}
                {prerequis.length > 0 && (
                  <ul className="prerequis">
                    {prerequis.map((p, j) => (
                      <li key={j} className={`prerequis--${p.etat}`}>
                        <span className="prerequis__icone" aria-hidden="true">{p.etat === "ok" ? "✓" : p.etat === "manque" ? "✗" : "•"}</span>
                        <span className="sr-only">{p.etat === "ok" ? "Rempli :" : p.etat === "manque" ? "Manquant :" : "Info :"}</span>
                        {/* Texte, précision, lien et étiquette dans un même bloc : un long texte passe à la ligne sous lui-même, pas sous l'icône. */}
                        <span className="prerequis__corps">
                          {/* En vert : ce que le perso a déjà. Une ligne regroupée (« Succès : A, B ») colore chaque élément. */}
                          {p.elements && !p.tactique ? (
                            <span className={p.etat === "ok" ? "vert" : undefined}>
                              {p.texte} : {p.elements.map((e, k) => (
                                <Fragment key={k}>{k > 0 && ", "}<span className={e.ok ? "vert" : undefined}>{e.texte}</span></Fragment>
                              ))}
                            </span>
                          ) : (
                            <span className={p.etat === "ok" ? "vert" : undefined}>{p.texte}</span>
                          )}
                          {p.detail && <span className={p.detail === "à confirmer" ? "discret a-confirmer" : "discret"}>{p.detail}</span>}
                          {p.lien && <Link to={p.lien}>Trouver quelqu'un dans la guilde</Link>}
                          {p.tactique && (
                            <Etiquette contenu={{ type: "combat", adversaires: [p.tactique.adversaire], tactique: true }}
                              quete={{ id: q.id, nom: p.tactique.quete }} />
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                </div>
                )}
              </div>
              {ouverte && ici.length > 0 && (
                <div className="meme-stade">
                  <span className="discret">{actuelle ? "Au même stade" : "En sont à cette étape"}</span>
                  <div className="pastilles">
                    {ici.map((x) => <Pastille key={x.perso.id} perso={x.perso} dispo={x.dispo} taille={30} />)}
                  </div>
                </div>
              )}
              {ouverte && (aidesEtape.length > 0 || modifiable) && (
                <div className="entraide">
                  {aidesEtape.length > 0 && (
                    <>
                      <span className="discret">Peuvent aider</span>
                      <ul className="entraide__liste">
                        {aidesEtape.map((a) => {
                          const x = annuaire?.persos.get(a.personnage_id);
                          if (!x) return null;
                          const dispo = estDispo(annuaire?.membres.get(x.membre_id), x.id);
                          return (
                            <li key={a.personnage_id}>
                              <NomAvecPastille perso={x} dispo={dispo} />
                              {a.note && <span>{a.note}</span>}
                              <span className="discret discret-taille">{ilYa(a.cree_le)}</span>
                              {modifiable && x.id === perso.id && (
                                <button type="button" className="lien-bouton" onClick={() => retirerMonAide(q.id)}>Retirer</button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                  {modifiable && !jAide && (
                    saisieAide?.queteId === q.id ? (
                      <div className="entraide__saisie">
                        <label className="sr-only" htmlFor={`aide-${q.id}`}>Ce que vous pouvez apporter</label>
                        <input
                          id={`aide-${q.id}`}
                          maxLength={140}
                          placeholder="Facultatif : strat connue, DD à accoupler, ressources…"
                          value={saisieAide.note}
                          onChange={(e) => setSaisieAide({ queteId: q.id, note: e.target.value })}
                          onKeyDown={(e) => e.key === "Enter" && validerAide()}
                        />
                        <button type="button" className="bouton bouton--vert" onClick={validerAide}>Je peux aider</button>
                        <button type="button" className="bouton" onClick={() => setSaisieAide(null)}>Annuler</button>
                      </div>
                    ) : (
                      <button type="button" className="lien-bouton" onClick={() => setSaisieAide({ queteId: q.id, note: "" })}>
                        🤝 {perso.nom} peut aider sur cette étape
                      </button>
                    )
                  )}
                </div>
              )}
            </li>
            </Fragment>
          );
        })}
      </ol>
      )}

      <div className={`recompense ${terminees === total ? "recompense--obtenue" : ""}`}
        style={{ "--dofus": dofus.couleur, "--dofus-accent": dofus.accent ?? dofus.couleur } as React.CSSProperties}>
        {categorie.estDofus
          ? (dofus.image
            ? <img className="dofus__oeuf dofus__oeuf--image recompense__oeuf" src={dofus.image} alt="" width={44} height={44} loading="lazy" decoding="async" />
            : <span className="dofus__oeuf recompense__oeuf" style={{ background: dofus.couleur }} aria-hidden="true" />)
          : <span className="recompense__trophee" aria-hidden="true">🏆</span>}
        <div>
          <strong>{categorie.estDofus ? `Dofus ${dofus.nom}` : `${dofus.nom} : série terminée`}</strong>
          <span className="discret">
            {terminees === total
              ? (categorie.estDofus ? ` · obtenu par ${perso.nom}` : ` · terminée par ${perso.nom}`)
              : ` · encore ${total - terminees} étape${total - terminees > 1 ? "s" : ""} sur ${total}`}
          </span>
        </div>
        {terminees === total && <span className="recompense__ok" aria-hidden="true">✓</span>}
      </div>
    </main>
  );
}

const SITE_DPLN = "https://www.dofuspourlesnoobs.com/";


/** Barre des catégories (Dofus, Frigost, Tour du monde…), partagée avec la page Progression. */
export function BarreCategories({ actif, onChoix, exclure = [], extras = [] }: {
  actif: Categorie; onChoix: (c: Categorie) => void; exclure?: string[];
  /** Page Quêtes seulement : boutons de vues à part (combats tactiques, quêtes journalières). */
  extras?: { nom: string; actif: boolean; onChoix: () => void }[];
}) {
  // Sur mobile, la barre défile : la catégorie choisie reste visible.
  const barre = useRef<HTMLDivElement>(null);
  const extraActif = extras.find((e) => e.actif)?.nom;
  useEffect(() => {
    const b = barre.current;
    const a = b?.querySelector<HTMLElement>(".onglet--actif");
    if (b && a && b.scrollWidth > b.clientWidth) b.scrollLeft = a.offsetLeft - b.offsetLeft - 20;
  }, [actif.id, extraActif]);
  return (
    <div ref={barre} className="onglets onglets--categories" role="group" aria-label="Catégorie de quêtes">
      {CATEGORIES.filter((c) => !exclure.includes(c.id)).map((c) =>
        aDesQuetes(c) ? (
          <button key={c.id} type="button" className={`onglet ${c.id === actif.id && !extras.some((e) => e.actif) ? "onglet--actif" : ""}`} aria-pressed={c.id === actif.id && !extras.some((e) => e.actif)} onClick={() => onChoix(c)}>
            {c.nom}
          </button>
        ) : (
          <button key={c.id} type="button" className="onglet onglet--vide" disabled>{c.nom} (à venir)</button>
        ),
      )}
      {extras.map((e) => (
        <button key={e.nom} type="button" className={`onglet ${e.actif ? "onglet--actif" : ""}`} aria-pressed={e.actif} onClick={e.onChoix}>{e.nom}</button>
      ))}
    </div>
  );
}

// Dernière série ouverte par catégorie, sur cet appareil (navigation privée : rien n'est gardé, sans erreur).
const cleDerniereSerie = (categorie: string) => `quetes:derniere-serie:${categorie}`;
function lireDerniereSerie(categorie: string): string | null {
  try { return localStorage.getItem(cleDerniereSerie(categorie)); } catch { return null; }
}
function noterDerniereSerie(categorie: string, serie: string) {
  try { localStorage.setItem(cleDerniereSerie(categorie), serie); } catch { /* stockage indisponible */ }
}

function titreSerie(c: Categorie, s: Dofus): string {
  // Pas de « Frigost : » devant : l'onglet de la catégorie est juste au-dessus (le titre tenait sur 3 lignes sur mobile).
  return c.estDofus ? `Dofus ${s.nom}` : s.nom;
}

export function OngletsDofus({ actif, onChoix }: { actif: Dofus; onChoix: (d: Dofus) => void }) {
  return <OngletsSeries series={DOFUS} actif={actif} onChoix={onChoix} libelle="Choix du Dofus" />;
}

/** Mélange une couleur « #rrggbb » avec du blanc (ratio 0 à 1) : texte clair assorti, lisible sur le fond sombre. */
function eclaircir(hex: string, ratio: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * ratio));
  return `rgb(${c.join(", ")})`;
}

function avecOpacite(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Variables CSS d'un onglet de Dofus primordial : bordure, léger fond et texte de sa couleur. */
function couleursPrimordial(d: Dofus): React.CSSProperties {
  const trait = d.accent ?? d.couleur; // l'Ébène, trop sombre, prend sa couleur d'accent
  const clair = d.id === "ivoire"; // une couleur presque blanche : fond plus léger
  return {
    "--c": trait,
    "--t": eclaircir(trait, clair ? 0.3 : 0.45),
    "--f": avecOpacite(d.couleur, clair ? 0.06 : 0.12),
    "--fa": avecOpacite(d.couleur, clair ? 0.14 : 0.26),
  } as React.CSSProperties;
}

export function OngletsSeries({ series, actif, onChoix, libelle }: { series: Dofus[]; actif: Dofus; onChoix: (d: Dofus) => void; libelle: string }) {
  const onglet = (d: Dofus) =>
    d.quetes.length > 0 ? (
      <button
        key={d.id}
        type="button"
        className={`onglet ${d.primordial ? "onglet--primordial" : ""} ${d.id === actif.id ? "onglet--actif" : ""}`}
        style={d.primordial ? couleursPrimordial(d) : undefined}
        aria-pressed={d.id === actif.id}
        onClick={() => onChoix(d)}
      >
        {d.nom}
      </button>
    ) : (
      <button key={d.id} type="button" className="onglet onglet--vide" disabled>{d.nom} (à venir)</button>
    );
  // Séries regroupées (alignement) : une ligne par groupe, avec son nom.
  const groupes = [...new Set(series.map((d) => d.groupe).filter((g): g is string => !!g))];
  if (groupes.length) {
    return (
      <div className="onglets-dofus" role="group" aria-label={libelle}>
        {groupes.map((g) => (
          <div key={g} className="onglets onglets--groupe">
            <span className={`onglets__groupe onglets__groupe--${g === "Bonta" ? "bonta" : "brakmar"}`}>{g}</span>
            {series.filter((d) => d.groupe === g).map((d) => (
              <span key={d.id} className={`onglet-camp onglet-camp--${g === "Bonta" ? "bonta" : "brakmar"}`}>{onglet(d)}</span>
            ))}
          </div>
        ))}
      </div>
    );
  }
  // Les primordiaux sur la première ligne, les autres Dofus en dessous.
  const primordiaux = series.filter((d) => d.primordial);
  const autres = series.filter((d) => !d.primordial);
  if (primordiaux.length === 0) {
    return <div className="onglets" role="group" aria-label={libelle}>{series.map(onglet)}</div>;
  }
  return (
    <div className="onglets-dofus" role="group" aria-label={libelle}>
      <div className="onglets">{primordiaux.map(onglet)}</div>
      {autres.length > 0 && <div className="onglets onglets--secondaires">{autres.map(onglet)}</div>}
    </div>
  );
}

/** Étiquette d'un contenu de quête. Avec `quete`, un combat tactique qui a une fiche devient un bouton « Strat ». */

/** Genre d'un combat : sur la carte (court) et dans le détail. */
function genreCombat(c: Extract<Contenu, { type: "combat" }>, tactique = false): { court: string; detail: string; classe: string; precision?: string } {
  if (tactique || c.tactique) return { court: "⚔ Tactique solo", detail: "Tactique solo", classe: "etiquette--solo" };
  if (c.groupe === false) return { court: "⚔ Solo", detail: "Combat solo", classe: "etiquette--solo" };
  if (c.groupe === true) return { court: "⚔ En groupe", detail: "Combat de groupe", classe: "etiquette--groupe" };
  if (c.origine === "zone") return { court: "⚔ En groupe possible", detail: "En groupe possible", classe: "etiquette--groupe" };
  if (c.origine === "quete") return { court: "⚔ Combat de quête", detail: "Combat de quête", classe: "etiquette--neutre", precision: "souvent solo, à confirmer" };
  return { court: "⚔ Combat", detail: "Combat", classe: "etiquette--neutre" };
}

/**
 * Petits indicateurs sur la carte d'une étape : donjon (son nom, le boss est dans le détail), genre de combat, objet à
 * fabriquer soi-même ou à apporter. « Fabrication » : la quête demande de fabriquer l'objet avec son propre métier.
 * « Objet à crafter » : il faut apporter un objet, que n'importe qui peut fabriquer (un membre, ou l'hôtel des ventes).
 */
function indicateurs(q: Quete): { texte: string; classe: string; bulle?: string }[] {
  const sortie: { texte: string; classe: string; bulle?: string }[] = [];
  const ajouter = (x: { texte: string; classe: string; bulle?: string }) => { if (!sortie.some((y) => y.texte === x.texte)) sortie.push(x); };
  for (const c of q.contenu) {
    if (c.type === "donjon") ajouter({ texte: `🏰 ${c.nom.replace(/\s*\([^)]*\)\s*$/, "")}`, classe: "etiquette--donjon", bulle: `Donjon : ${c.nom}` });
    else if (c.type === "combat") {
      const fiche = guideCombat(q.id, c.adversaires[0]);
      const g = genreCombat(c, !!fiche && fiche.genre !== "astuce");
      ajouter({ texte: g.court, classe: g.classe, bulle: `${c.adversaires.join(", ")}${g.precision ? ` : ${g.precision}` : ""}` });
    } else if (c.type === "drop_quete") ajouter({ texte: "🎒 Objet à récupérer", classe: "etiquette--groupe", bulle: `${c.quantite} × ${c.objet}, sur ${c.monstre} (${c.zone})` });
  }
  if (q.aide?.includes("combat") && !q.contenu.some((c) => c.type === "combat" || c.type === "donjon")) ajouter({ texte: "⚔ Combat", classe: "etiquette--neutre" });
  if (q.aide?.includes("fabrication")) {
    const metiers = (q.prerequis ?? []).filter((p): p is Extract<Prerequis, { type: "metier" }> => p.type === "metier" && !!p.personnel).map((p) => `${p.metier} ${p.niveau}`);
    ajouter({ texte: `🔨 À fabriquer soi-même${metiers.length ? ` (${metiers.join(", ")})` : ""}`, classe: "etiquette--solo", bulle: "La quête demande de fabriquer l'objet avec son propre métier : personne ne peut le faire à ta place." });
  }
  const aApporter = (q.aide ?? []).map((a) => /^objet à crafter \((.+)\)$/.exec(a)?.[1]).filter((m): m is string => !!m);
  if (aApporter.length) ajouter({ texte: `📦 Objet à apporter (${aApporter.join(", ")})`, classe: "etiquette--theme", bulle: "Objet à rapporter, fabriqué par ce métier : un membre de la guilde peut le faire pour toi, ou tu l'achètes." });
  return sortie;
}

export function Etiquette({ contenu: c, quete }: { contenu: Contenu; quete?: { id: string; nom: string } }) {
  const [strat, setStrat] = useState(false);
  switch (c.type) {
    case "combat": {
      const fiche = quete ? guideCombat(quete.id, c.adversaires[0]) : undefined;
      const tactiqueParFiche = !!fiche && fiche.genre !== "astuce";
      const genre = genreCombat(c, tactiqueParFiche);
      const classe = `etiquette ${genre.classe}`;
      const libelle = `${genre.detail} : ${c.adversaires.join(", ")}${genre.precision ? ` (${genre.precision})` : ""}`;
      if (!fiche || !quete) return <span className={classe}>{libelle}</span>;
      return (
        <>
          <button type="button" className={`${classe} etiquette--strat`} aria-haspopup="dialog" onClick={() => setStrat(true)}>
            {libelle}<span className="etiquette__strat">Strat</span>
          </button>
          {strat && (
            <Fenetre titre={fiche.adversaire} onFermer={() => setStrat(false)} large>
              <FicheCombat guide={fiche} quete={quete.nom} />
            </Fenetre>
          )}
        </>
      );
    }
    case "donjon":
      return <span className="etiquette etiquette--donjon"><TexteEtats texte={`Donjon : ${c.nom}`} /></span>;
    case "drop_quete":
      return <span className="etiquette etiquette--groupe">{c.quantite} × {c.objet}, {c.monstre} ({c.zone})</span>;
  }
}

/** Toutes les strats de combats tactiques, rangées par série de quêtes (ordre du site), puis celles hors des quêtes suivies. */
function ListeCombatsTactiques() {
  const [ouverte, setOuverte] = useState<{ guide: GuideCombat; quete: string } | null>(null);
  const groupes: { titre: string; lignes: { guide: GuideCombat; quete: string }[] }[] = [];
  for (const c of CATEGORIES) for (const s of c.series) {
    // nomQuete : combat d'une quête non suivie, rattaché à l'étape qui la demande en prérequis (on affiche la vraie quête).
    const lignes = s.quetes.flatMap((q) => COMBATS_TACTIQUES.filter((g) => g.quete === q.id && g.genre !== "astuce").map((guide) => ({ guide, quete: guide.nomQuete ?? q.nom })));
    if (lignes.length) groupes.push({ titre: titreSerie(c, s), lignes });
  }
  const horsSuivi = COMBATS_TACTIQUES.filter((g) => !g.quete).map((guide) => ({ guide, quete: guide.nomQuete ?? "" }));
  if (horsSuivi.length) groupes.push({ titre: "Hors des quêtes suivies", lignes: horsSuivi });
  return (
    <div className="combats-tactiques">
      {groupes.map((gr) => (
        <section key={gr.titre}>
          <h2>{gr.titre}</h2>
          <ul>
            {gr.lignes.map((l) => (
              <li key={`${l.quete}-${l.guide.adversaire}`}>
                <button type="button" aria-haspopup="dialog" onClick={() => setOuverte(l)}>
                  <strong>{l.guide.adversaire}</strong>
                  <span className="discret">{l.quete}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {ouverte && (
        <Fenetre titre={ouverte.guide.adversaire} onFermer={() => setOuverte(null)} large>
          <FicheCombat guide={ouverte.guide} quete={ouverte.quete} />
        </Fenetre>
      )}
    </div>
  );
}
