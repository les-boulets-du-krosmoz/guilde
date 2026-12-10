import { useEffect, useMemo, useState } from "react";
import {
  CARTE, COLONNES, DE, NOMS, ORDRE, PORTEE_DEPART, PV_DEPART, RANGEES, SOIN,
  chemin, departLigne, echanger, fixe, lettre, memePlateau, nomCase, optionsEchange, planifier, plateauValide, prevoirOeil, relies,
  type Case, type Element, type Option, type Plateau,
} from "../lib/cheminsCra";

// Outil du combat « Malédiction de Crâ » (quête « Le destin de Kalisthe ») : le terrain de 12 × 8 élémentaires, vu comme
// en jeu (votre côté en bas à gauche, l'Œil en haut à droite), le calcul des chemins et le suivi d'un combat.
// Les règles (placement, échange, flèche, déplacement de l'Œil) viennent des données du jeu : src/lib/cheminsCra.ts.

const L = 56; // largeur d'un losange
const H = L / 2;

// Vocabulaire des joueurs : colonnes A à H (r), lignes 1 à 12 (c) ; ligne 0 pour le perso, ligne 13 pour l'Œil.
// Chemins relevés en jeu sur cette carte : un par élément, de la ligne 1 à la ligne 12, sans case commune.
const RELEVES: { nom: string; chemins: Record<Element, Case[]> }[] = [
  {
    nom: "Relevé en jeu",
    chemins: {
      feu: chemin("G1 F2 E3 D4 C5 B6 A7 A8 B9 C10 D11 E12"),
      air: chemin("H1 H2 G3 F4 G5 H6 G7 F8 E9 D10 C11 B12"),
      terre: chemin("B1 C2 D3 E4 F5 F6 E7 D8 C9 B10 A11 A12"),
      eau: chemin("A1 A2 B3 C4 D5 E6 F7 G8 H9 G10 F11 G12"),
    },
  },
];

function centre(k: Case) {
  // Ligne (c) vers le haut à droite, colonne (r) vers le bas à droite, comme sur l'écran du jeu.
  const x = (k.c + k.r) * (L / 2) + L / 2;
  const y = (k.r - k.c) * (H / 2) + (COLONNES - 1) * (H / 2) + H / 2;
  return { x, y };
}
const losange = (k: Case) => {
  const { x, y } = centre(k);
  return `${x},${y - H / 2} ${x + L / 2},${y} ${x},${y + H / 2} ${x - L / 2},${y}`;
};
const voisines = (a: Case, b: Case) => Math.max(Math.abs(a.c - b.c), Math.abs(a.r - b.r)) === 1;
const echanges = (plateau: Plateau, el: Element, cases: Case[]) => cases.filter((k) => plateau[k.r][k.c] !== el).length;

const CLE = "outil-chemins-cra";
const CLE_PARTIE = "outil-chemins-cra-partie";
type Traces = Partial<Record<Element, Case[]>>;
// État d'un combat ; l'historique garde l'état avant chaque action (échange ou validation) pour l'annuler.
type Partie = {
  plateau: Plateau;
  positions: (number | null)[]; // colonne de l'Œil après n échanges (0 : début du combat)
  perso: number | null; // colonne du perso sur la ligne 0
  pv: number;
  valides: Element[];
  echanges: number;
};
type Etat = Partie & { historique: Partie[] };
const partieNeuve = (plateau: Plateau = CARTE): Etat => ({ plateau, positions: [], perso: null, pv: PV_DEPART, valides: [], echanges: 0, historique: [] });
function lireEtat(): Etat {
  try {
    const e = JSON.parse(localStorage.getItem(CLE_PARTIE) ?? "null");
    if (e && plateauValide(e.plateau) && Array.isArray(e.positions) && Array.isArray(e.historique) && Array.isArray(e.valides) && typeof e.pv === "number") return e as Etat;
  } catch { /* nouveau combat */ }
  return partieNeuve();
}
function lireTraces(): Traces {
  try { return JSON.parse(localStorage.getItem(CLE) ?? "{}"); } catch { return {}; }
}
const ecrire = (cle: string, valeur: unknown) => {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* stockage indisponible : tout vit le temps de la page */ }
};
/** « B », « B ou D », « A, B ou D ». */
const ou = (rangees: number[]) => {
  const t = rangees.map(lettre);
  return t.length < 2 ? t.join("") : `${t.slice(0, -1).join(", ")} ou ${t[t.length - 1]}`;
};

function Cadenas({ x, y }: { x: number; y: number }) {
  return (
    <g className="cra__cadenas" transform={`translate(${x - 4.5} ${y - 4.5})`} aria-hidden="true">
      <path d="M2.2 4V2.8a2.3 2.3 0 0 1 4.6 0V4" />
      <rect x="1" y="4" width="7" height="5" rx="1" />
    </g>
  );
}
function Trace({ el, cases, plateau, pointille }: { el: Element; cases: Case[]; plateau: Plateau; pointille?: boolean }) {
  if (!cases.length) return null;
  const pts = cases.map(centre);
  return (
    <g className={`cra__trace cra__trace--${el}${pointille ? " cra__trace--perso" : ""}`}>
      <polyline points={pts.map((p) => `${p.x},${p.y}`).join(" ")} />
      {cases.map((k, i) => plateau[k.r][k.c] !== el && <circle key={i} cx={pts[i].x} cy={pts[i].y} r={6} />)}
    </g>
  );
}
function Oeil({ x, y }: { x: number; y: number }) {
  return (
    <g className="cra__oeil" aria-hidden="true">
      <path d={`M${x - 11},${y} Q${x},${y - 9} ${x + 11},${y} Q${x},${y + 9} ${x - 11},${y}Z`} />
      <circle cx={x} cy={y} r={3.6} />
    </g>
  );
}

type Vue = "calcul" | number; // calcul automatique, ou n° du relevé
type Outil = Element | "modifier" | "echanger" | null;

export function OutilCheminsCra() {
  const [etat, setEtat] = useState<Etat>(lireEtat);
  const [vue, setVue] = useState<Vue>("calcul");
  const [visibles, setVisibles] = useState<Set<Element>>(new Set(ORDRE));
  // Outil du clic sur une case : échanger avec l'Œil, corriger la carte (Feu ↔ Terre) ou tracer un chemin.
  const [outil, setOutil] = useState<Outil>(null);
  const [traces, setTraces] = useState<Traces>(lireTraces);
  const [copie, setCopie] = useState(false);

  useEffect(() => ecrire(CLE, traces), [traces]);
  useEffect(() => ecrire(CLE_PARTIE, etat), [etat]);

  const { plateau, historique, positions, pv } = etat;
  const enCombat = historique.length > 0;
  const carteDuJeu = memePlateau(plateau, CARTE);
  // Le relevé ne vaut que pour la carte de départ.
  const vueActive: Vue = !carteDuJeu && vue !== "calcul" ? "calcul" : vue;
  const actifs = ORDRE.filter((el) => !etat.valides.includes(el));
  const cleActifs = actifs.join();
  const plan = useMemo(() => planifier(plateau, actifs), [plateau, cleActifs]);
  const chemins: Partial<Record<Element, Case[]>> = vueActive === "calcul" ? plan.chemins : RELEVES[vueActive].chemins;
  const compte = (el: Element) => (vueActive === "calcul" ? plan.par[el] ?? Infinity : echanges(plateau, el, chemins[el] ?? []));
  const total = actifs.reduce((n, el) => n + compte(el), 0);
  const portee = PORTEE_DEPART + etat.echanges;
  const oeil = positions[etat.echanges] ?? null;
  const enFace = oeil === null ? null : plateau[oeil][COLONNES - 1];
  // Œil : places possibles maintenant (s'il n'est pas encore placé) et après le prochain échange.
  const prevues = useMemo(() => prevoirOeil(positions, etat.echanges), [positions, etat.echanges]);
  const suivantes = useMemo(() => (oeil === null ? new Map<number, number>() : prevoirOeil(positions, etat.echanges + 1)), [positions, etat.echanges, oeil]);
  // Écart : une place vue que les règles du jeu ne permettaient pas.
  const ecart = useMemo(() => {
    for (let n = 0; n <= etat.echanges; n++) {
      const vu = positions[n];
      if (vu != null && !prevoirOeil(positions, n).has(vu)) return n;
    }
    return null;
  }, [positions, etat.echanges]);
  const options = useMemo(() => (oeil === null || pv <= 1 ? [] : optionsEchange(plateau, actifs, oeil, portee)), [plateau, cleActifs, portee, oeil, pv]);
  const departs = useMemo(() => Object.fromEntries(actifs.map((el) => [el, departLigne(plateau, el, etat.perso)])) as Record<Element, number | null>, [plateau, cleActifs, etat.perso]);
  const lignesPretes = actifs.filter((el) => departs[el] !== null);
  // PV serrés : la ligne la plus proche d'être finie passe avant tout, sinon on tombe à 0 avant le premier soin.
  const plusProche = lignesPretes.length ? null : actifs.filter((el) => (plan.par[el] ?? Infinity) < Infinity).sort((a, b) => plan.par[a]! - plan.par[b]!)[0] ?? null;
  const manque = plusProche === null ? 0 : plan.par[plusProche]!;
  const perdu = pv <= 0 || (plusProche !== null && pv <= manque);
  const urgence = !perdu && plusProche !== null && pv - manque <= 2;
  const utiles = options.filter((o) => o.gain > 0)
    .sort((a, b) => (urgence ? (b.gains[plusProche!] ?? 0) - (a.gains[plusProche!] ?? 0) : 0) || b.score - a.score);
  // Sans gain tout de suite, mais envoie en face de l'Œil un élémentaire qui servira à un prochain passage.
  const preparent = options.filter((o) => o.gain === 0 && o.score > 0);
  const sansPerte = options.filter((o) => o.gain === 0 && o.score <= 0);
  const cercles = utiles.length ? utiles : preparent.length ? preparent : sansPerte;
  const seuilSoin = PV_DEPART - SOIN;

  // Une action de combat : l'état d'avant va dans l'historique.
  const agir = (f: (p: Partie) => Partie) => setEtat(({ historique: h, ...p }) => ({ ...f(p), historique: [...h, p] }));
  const changer = (f: (p: Partie) => Partie) => setEtat(({ historique: h, ...p }) => ({ ...f(p), historique: h }));

  const placerOeil = (r: number) => changer((p) => {
    const pos = p.positions.slice(0, p.echanges + 1);
    pos[p.echanges] = r;
    return { ...p, positions: pos };
  });
  const placerPerso = (r: number) => changer((p) => ({ ...p, perso: p.perso === r ? null : r }));
  const basculer = (el: Element) => setVisibles((v) => { const n = new Set(v); if (n.has(el)) n.delete(el); else n.add(el); return n; });
  const valider = (el: Element) => {
    const depart = departs[el];
    if (depart === null || depart === undefined) return;
    // La flèche part de la case devant vous et éteint tous les élémentaires reliés à elle.
    const eteints = relies(plateau, { c: 0, r: depart });
    agir((p) => ({
      ...p,
      valides: [...p.valides, el],
      pv: Math.min(PV_DEPART, p.pv + SOIN),
      perso: depart,
      plateau: p.plateau.map((l, r) => l.map((x, c) => (eteints.some((k) => k.c === c && k.r === r) ? "neutre" : x))),
    }));
  };
  const cliquer = (k: Case) => {
    if (outil === "echanger") {
      if (oeil === null || k.c + 1 > portee || (k.c === COLONNES - 1 && k.r === oeil)) return;
      agir((p) => {
        const n = p.echanges + 1;
        const pos = p.positions.slice(0, n);
        const possibles = prevoirOeil(pos, n);
        if (possibles.size === 1) pos[n] = [...possibles.keys()][0]; // place sûre : l'Œil y est mis d'office
        return { ...p, plateau: echanger(p.plateau, k, oeil), pv: p.pv - 1, echanges: n, perso: k.r, positions: pos };
      });
      return;
    }
    if (outil === "modifier") {
      const el = plateau[k.r][k.c];
      if (enCombat || fixe(k.c, k.r) || (el !== "feu" && el !== "terre")) return; // Air et Eau ne bougent pas
      changer((p) => ({ ...p, plateau: p.plateau.map((ligne, r) => ligne.map((x, c) => (c === k.c && r === k.r ? (x === "feu" ? "terre" : "feu") : x))) }));
      return;
    }
    if (!outil) return;
    // Tracer : un clic ajoute la case si elle touche la précédente (ligne ou diagonale) ; un clic sur la dernière la retire.
    setTraces((t) => {
      const actuel = t[outil] ?? [];
      const dernier = actuel[actuel.length - 1];
      if (dernier && dernier.c === k.c && dernier.r === k.r) return { ...t, [outil]: actuel.slice(0, -1) };
      if (dernier && !voisines(dernier, k)) return t;
      if (actuel.some((x) => x.c === k.c && x.r === k.r)) return t;
      return { ...t, [outil]: [...actuel, k] };
    });
  };
  const annuler = () => setEtat((e) => {
    const h = e.historique;
    return h.length ? { ...h[h.length - 1], historique: h.slice(0, -1) } : e;
  });
  const reset = () => {
    if (!window.confirm("Reset : recharger la carte du combat et effacer tous les changements (échanges, corrections, validations, place de l'Œil) ? Vos tracés sont gardés.")) return;
    setEtat(partieNeuve());
  };
  const texteTraces = ORDRE.filter((el) => traces[el]?.length).map((el) => `${NOMS[el]} : ${traces[el]!.map(nomCase).join(" ")}`).join("\n");
  const copier = async () => {
    try { await navigator.clipboard.writeText(texteTraces); setCopie(true); setTimeout(() => setCopie(false), 2000); } catch { /* copie refusée : le texte reste affiché */ }
  };
  const liste = (o: Option[]) => o.slice(0, 8).map((x) => nomCase(x.k) + (x.gain > 1 ? ` (−${x.gain})` : "")).join(", ") + (o.length > 8 ? "…" : "");
  const rangeesSuivantes = [...suivantes.keys()].sort();

  return (
    <section className="outil-memoire cra" aria-label="Terrain du combat">
      <h3>Terrain et chemins</h3>
      <p className="discret">
        Votre perso se déplace sur la ligne 0 (en bas à gauche), l'Œil sur la ligne 13 (en haut à droite). Les deux sorts se lancent en ligne : placez-vous en face de la colonne de la case visée.
        Un chemin relie les lignes 1 à 12 par des élémentaires du même élément, côte à côte ou en diagonale, sans case commune avec un autre chemin. Un point : élémentaire à échanger (1 PV par échange).
      </p>
      <div className="outil-memoire__palette" role="group" aria-label="Chemins à afficher">
        <button type="button" className={`onglet${vueActive === "calcul" ? " onglet--actif" : ""}`} aria-pressed={vueActive === "calcul"} onClick={() => setVue("calcul")}>Moins d'échanges (calcul)</button>
        {carteDuJeu && RELEVES.map((s, i) => (
          <button key={s.nom} type="button" className={`onglet${vueActive === i ? " onglet--actif" : ""}`} aria-pressed={vueActive === i} onClick={() => setVue(i)}>{s.nom}</button>
        ))}
        <span className="discret">{total === Infinity ? "un élément est bloqué" : `${total} échange${total > 1 ? "s" : ""} restant${total > 1 ? "s" : ""}`}</span>
      </div>
      <div className="outil-memoire__palette" role="group" aria-label="Éléments">
        {ORDRE.map((el) => {
          const valide = etat.valides.includes(el);
          const n = compte(el);
          return (
            <span key={el} className="cra__element">
              <button type="button" className={`onglet${visibles.has(el) && !valide ? " onglet--actif" : ""}`} aria-pressed={visibles.has(el) && !valide} disabled={valide} onClick={() => basculer(el)}>
                <span className={`cra__pastille cra__pastille--${el}`} aria-hidden="true" />{NOMS[el]} : {valide ? "validé" : n === Infinity ? "bloqué" : n}
              </button>
              {!valide && departs[el] !== null && <button type="button" className="lien-bouton" onClick={() => valider(el)}>valider</button>}
            </span>
          );
        })}
      </div>
      <div className="outil-memoire__palette" role="radiogroup" aria-label="Clic sur une case">
        <span className="discret">Clic sur une case :</span>
        <button type="button" role="radio" aria-checked={outil === "echanger"} className={`onglet${outil === "echanger" ? " onglet--actif" : ""}`} onClick={() => setOutil(outil === "echanger" ? null : "echanger")}>Échanger avec l'Œil</button>
        {!enCombat && (
          <button type="button" role="radio" aria-checked={outil === "modifier"} className={`onglet${outil === "modifier" ? " onglet--actif" : ""}`} onClick={() => setOutil(outil === "modifier" ? null : "modifier")}>Corriger la carte (Feu ↔ Terre)</button>
        )}
        {ORDRE.map((el) => (
          <button key={el} type="button" role="radio" aria-checked={outil === el} className={`onglet${outil === el ? " onglet--actif" : ""}`} onClick={() => setOutil(outil === el ? null : el)}>
            <span className={`cra__pastille cra__pastille--${el}`} aria-hidden="true" />Tracer {NOMS[el]}
          </button>
        ))}
      </div>
      <div className="cra__combat" aria-live="polite">
        <div className="cra__conseils">
          <p>
            <strong>{pv} PV</strong> sur {PV_DEPART} · portée {Math.min(portee, COLONNES)} (lignes 1 à {Math.min(portee, COLONNES)}, {etat.echanges} échange{etat.echanges > 1 ? "s" : ""})
            {oeil !== null && <> · Œil en colonne {lettre(oeil)}, en face d'un élémentaire <strong>{DE[enFace!]}</strong></>}
          </p>
          <ul>
            {oeil === null && (
              <li>
                <strong>{etat.echanges ? "Où est allé l'Œil ?" : "Où est l'Œil ?"}</strong> Cliquez sa case sur la ligne 13
                {prevues.size > 0 && <> : {ou([...prevues.keys()].sort())} d'après les règles du jeu</>}.
              </li>
            )}
            {ecart !== null && <li><strong>L'Œil n'est pas là où les règles du jeu le mettent</strong> (après {ecart} échange{ecart > 1 ? "s" : ""}). Vérifiez sa case ; si elle est juste, signalez-le.</li>}
            {oeil !== null && rangeesSuivantes.length > 0 && (
              <li>Après le prochain échange, l'Œil ira en <strong>{ou(rangeesSuivantes)}</strong>{rangeesSuivantes.length === 1 && <> (en face : {NOMS[plateau[rangeesSuivantes[0]][COLONNES - 1]]})</>}.</li>
            )}
            {!actifs.length && <li>Les quatre éléments sont validés.</li>}
            {pv <= 0 && <li><strong>0 PV : combat perdu.</strong> Reset pour recommencer.</li>}
            {pv > 0 && perdu && <li><strong>Plus assez de PV</strong> pour finir une ligne ({manque} échange{manque > 1 ? "s" : ""} pour celle {DE[plusProche!]}, {pv} PV) : le combat est perdu.</li>}
            {lignesPretes.map((el) => (
              <li key={el}>
                Ligne {DE[el]} prête : {pv <= seuilSoin
                  ? <>validez-la, flèche depuis la colonne <strong>{lettre(departs[el]!)}</strong>.</>
                  : <>attendez d'être à {seuilSoin} PV ou moins pour la valider, le soin servira en entier.</>}
              </li>
            ))}
            {urgence && (
              <li><strong>PV serrés</strong> : encore {manque} échange{manque > 1 ? "s" : ""} pour finir la ligne {DE[plusProche!]}, avec {pv} PV. Finissez-la en priorité.</li>
            )}
            {pv === 1 && actifs.length > 0 && <li><strong>Plus qu'1 PV</strong> : un échange de plus et c'est perdu.</li>}
            {oeil !== null && pv > 1 && actifs.length > 0 && !perdu && (utiles.length
              ? <li>Échanges utiles : <strong>{liste(utiles)}</strong> (le premier en priorité ; placez-vous en face de sa colonne).</li>
              : preparent.length
                ? <li>Rien d'utile tout de suite. Pour préparer la suite : <strong>{nomCase(preparent[0].k)}</strong>, qui met un élémentaire {DE[preparent[0].envoie ?? plateau[preparent[0].k.r][preparent[0].k.c]]} en face de l'Œil pour un prochain passage{preparent.length > 1 && <> (ou {liste(preparent.slice(1, 4))})</>}.</li>
                : sansPerte.length
                  ? <li>Aucun échange utile à portée. Pour faire bouger l'Œil sans rien perdre (1 PV) : {liste(sansPerte)}.</li>
                  : <li>Aucun échange à portée sans perte.</li>)}
          </ul>
        </div>
        <span className="cra__combat-actions">
          {enCombat && <button type="button" className="bouton bouton--petit" onClick={annuler}>Annuler la dernière action</button>}
          <button type="button" className="bouton bouton--petit" onClick={reset}>Reset</button>
          {texteTraces && <button type="button" className="bouton bouton--petit" onClick={() => setTraces({})}>Effacer mes tracés</button>}
        </span>
      </div>
      <div className="outil-memoire__carte">
        <svg viewBox="-40 -20 640 330" role="img" aria-label="Terrain de 12 lignes sur 8 colonnes, une case par élémentaire, avec la ligne du perso et celle de l'Œil">
          {/* Lignes 0 (perso) et 13 (Œil) : un clic y place le perso ou l'Œil */}
          {Array.from({ length: RANGEES }, (_, r) => [-1, COLONNES].map((c) => {
            const k = { c, r };
            const ligneOeil = c === COLONNES;
            const ici = ligneOeil ? oeil === r : etat.perso === r;
            const attendue = ligneOeil && oeil === null && prevues.has(r);
            const prochaine = ligneOeil && oeil !== null && suivantes.has(r);
            const { x, y } = centre(k);
            return (
              <g key={`l${c}-${r}`} className={`cra__rail${ici ? " cra__rail--ici" : ""}${attendue ? " cra__rail--attente" : ""}${prochaine ? " cra__rail--suivant" : ""}`}
                onClick={() => (ligneOeil ? placerOeil(r) : placerPerso(r))}>
                <title>{ligneOeil ? `Ligne 13, colonne ${lettre(r)} : placer l'Œil ici` : `Ligne 0, colonne ${lettre(r)} : placer votre perso ici`}</title>
                <polygon points={losange(k)} />
                {ici && (ligneOeil ? <Oeil x={x} y={y} /> : <text x={x} y={y + 3}>Vous</text>)}
              </g>
            );
          }))}
          {plateau.flatMap((ligne, r) => ligne.map((el, c) => {
            const k = { c, r };
            const { x, y } = centre(k);
            const horsPortee = outil === "echanger" && (c + 1 > portee || oeil === null);
            const enFaceOeil = oeil === r && c === COLONNES - 1;
            const cliquable = outil === "echanger" ? !horsPortee && !enFaceOeil
              : outil === "modifier" ? !enCombat && !fixe(c, r) && (el === "feu" || el === "terre")
              : !!outil;
            const alignee = etat.perso === r && c + 1 <= portee;
            return (
              <g key={`${c}-${r}`} className={`cra__case cra__case--${el}${cliquable ? " cra__case--cliquable" : ""}${horsPortee ? " cra__case--hors-portee" : ""}${enFaceOeil ? " cra__case--face" : ""}${alignee ? " cra__case--alignee" : ""}`} onClick={() => cliquer(k)}>
                <title>{`${nomCase(k)} : ${NOMS[el]}${el === "neutre" ? " (ligne validée)" : ""}${fixe(c, r) ? " (place fixe au début du combat)" : ""}${enFaceOeil ? " — en face de l'Œil" : ""}`}</title>
                <polygon points={losange(k)} />
                <text x={x} y={y + 3}>{NOMS[el][0]}</text>
                {fixe(c, r) && <Cadenas x={x + 12} y={y} />}
              </g>
            );
          }))}
          {actifs.filter((el) => visibles.has(el)).map((el) => <Trace key={el} el={el} cases={chemins[el] ?? []} plateau={plateau} />)}
          {ORDRE.map((el) => traces[el]?.length ? <Trace key={`t${el}`} el={el} cases={traces[el]!} plateau={plateau} pointille /> : null)}
          {cercles.slice(0, 8).map((o, i) => {
            const { x, y } = centre(o.k);
            return <circle key={`u${nomCase(o.k)}`} className={`${utiles.length || preparent.length ? "cra__utile" : "cra__sans-perte"}${i === 0 ? " cra__utile--premier" : ""}`} cx={x} cy={y} r={11} />;
          })}
          {/* Repères : colonnes (A à H) le long de la ligne du perso, lignes (1 à 12) le long du bord bas */}
          {Array.from({ length: RANGEES }, (_, r) => {
            const { x, y } = centre({ c: -1, r });
            return <text key={`r${r}`} className="cra__repere" x={x - L / 2 - 2} y={y + H / 2 + 6}>{lettre(r)}</text>;
          })}
          {Array.from({ length: COLONNES }, (_, c) => {
            const { x, y } = centre({ c, r: RANGEES - 1 });
            return <text key={`c${c}`} className="cra__repere" x={x + L / 2 - 4} y={y + H / 2 + 6}>{c + 1}</text>;
          })}
        </svg>
      </div>
      {texteTraces && (
        <div className="cra__export">
          <pre>{texteTraces}</pre>
          <button type="button" className="bouton bouton--petit" onClick={copier}>{copie ? "Copié" : "Copier mes tracés"}</button>
        </div>
      )}
      <p className="discret outil-memoire__legende">
        Cadenas : Air et Eau, sur ces diagonales au début du combat. La carte est celle du jeu ; si la vôtre diffère, « Corriger la carte » avant le premier échange.
        En combat : placez l'Œil, puis « Échanger avec l'Œil » sur la case visée. L'outil fait l'échange, compte les PV et la portée, et place l'Œil quand sa case est sûre (sinon il vous demande laquelle).
        Cercle blanc : échange conseillé (le plus épais en premier). Il compte les deux cases : la case visée, et la ligne 12 qui reçoit l'élémentaire visé et sert de réserve pour les passages suivants de l'Œil. Cercle gris : échange sans perte, pour faire bouger l'Œil.
        Une ligne validée devient neutre : viser un neutre ne l'échange pas, mais coûte 1 PV et fait bouger l'Œil. Les conseils suivent un calcul simple, pas une solution parfaite : le hasard de l'Œil peut faire perdre.
      </p>
    </section>
  );
}
