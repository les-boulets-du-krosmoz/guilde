// Règles du combat « Malédiction de Crâ » (quête « Le destin de Kalisthe »), lues dans les données du jeu (3.7) :
// placement des élémentaires, sort d'échange, flèche de validation, déplacement de l'Œil.
// Repère : c de 0 à 11 (lignes 1 à 12 des joueurs, de votre côté à la ligne rouge), r de 0 à 7 (colonnes A à H).

export type Element = "feu" | "eau" | "terre" | "air";
export type Cellule = Element | "neutre"; // neutre : élémentaire « éteint » par une ligne validée
export type Case = { c: number; r: number };
export type Plateau = Cellule[][];

export const COLONNES = 12;
export const RANGEES = 8;
const N = COLONNES * RANGEES;
export const PV_DEPART = 10; // PV de Kalisthe, aussi son maximum
export const SOIN = 5; // rendu à la première validation de chaque élément
export const PORTEE_DEPART = 2; // colonnes 1 à 2 ; +1 à chaque échange

export const NOMS: Record<Cellule, string> = { feu: "Feu", eau: "Eau", terre: "Terre", air: "Air", neutre: "Neutre" };
export const DE: Record<Cellule, string> = { feu: "de Feu", eau: "d'Eau", terre: "de Terre", air: "d'Air", neutre: "neutre" };
export const ORDRE: Element[] = ["feu", "eau", "terre", "air"];
const PRIORITE: Element[] = ["air", "eau", "feu", "terre"]; // à égalité, Air et Eau passent d'abord
export const CELLULES = new Set<string>([...ORDRE, "neutre"]);

/** Air et Eau : sur ces diagonales (cadenas sur la carte). */
export const fixe = (c: number, r: number): Element | null =>
  (c + r) % 4 === 0 ? "air" : (((c - r) % 4) + 4) % 4 === 1 ? "eau" : null;
// Feu ou Terre des autres cases (une chaîne par rangée, colonnes 1 à 12 ; « . » = Air ou Eau).
// Ce placement est celui des données du jeu, et celui de la capture du combat.
const FEU_TERRE = [
  "..TF..TF..TF",
  "TF..TF..TF..",
  "FT..FT..FT..",
  "..FT..FT..FT",
  "..TF..TF..TF",
  "TF..TF..TF..",
  "FT..FT..FT..",
  "..FT..FT..FT",
];
export const CARTE: Plateau = Array.from({ length: RANGEES }, (_, r) =>
  Array.from({ length: COLONNES }, (_, c) => fixe(c, r) ?? (FEU_TERRE[r][c] === "F" ? "feu" : "terre")),
);
export const memePlateau = (a: Plateau, b: Plateau) => a.every((ligne, r) => ligne.every((el, c) => el === b[r][c]));
export const plateauValide = (p: unknown): p is Plateau =>
  Array.isArray(p) && p.length === RANGEES && p.every((l) => Array.isArray(l) && l.length === COLONNES && l.every((x) => CELLULES.has(x)));

export const lettre = (r: number) => "ABCDEFGH"[r];
export const nomCase = (k: Case) => `${lettre(k.r)}${k.c + 1}`;
const lire = (t: string): Case => ({ r: "ABCDEFGH".indexOf(t[0]), c: Number(t.slice(1)) - 1 });
export const chemin = (t: string) => t.split(" ").map(lire);
const versCase = (i: number): Case => ({ c: i % COLONNES, r: Math.floor(i / COLONNES) });
const cellule = (p: Plateau, i: number) => p[Math.floor(i / COLONNES)][i % COLONNES];
function* voisins(i: number) {
  const c = i % COLONNES, r = Math.floor(i / COLONNES);
  for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
    const vc = c + dc, vr = r + dr;
    if ((dc || dr) && vc >= 0 && vc < COLONNES && vr >= 0 && vr < RANGEES) yield vr * COLONNES + vc;
  }
}

/**
 * Échange : la case visée et celle en face de l'Œil (colonne 12 de sa rangée) échangent leur élémentaire.
 * Un élémentaire neutre ne peut pas être visé : le sort part quand même (1 PV, +1 PO, l'Œil bouge) sans rien échanger.
 */
export function echanger(plateau: Plateau, k: Case, oeil: number): Plateau {
  if (plateau[k.r][k.c] === "neutre") return plateau;
  return plateau.map((ligne, r) => ligne.map((el, c) => {
    if (c === k.c && r === k.r) return plateau[oeil][COLONNES - 1];
    if (c === COLONNES - 1 && r === oeil) return plateau[k.r][k.c];
    return el;
  }));
}

/** Élémentaires du même élément reliés à une case (côte à côte ou en diagonale). */
export function relies(plateau: Plateau, k: Case): Case[] {
  const el = plateau[k.r][k.c];
  if (el === "neutre") return [];
  const vu = new Uint8Array(N), pile = [k.r * COLONNES + k.c], sortie: Case[] = [];
  vu[pile[0]] = 1;
  while (pile.length) {
    const i = pile.pop()!;
    sortie.push(versCase(i));
    for (const v of voisins(i)) if (!vu[v] && cellule(plateau, v) === el) { vu[v] = 1; pile.push(v); }
  }
  return sortie;
}
/**
 * Rangée d'où la flèche valide l'élément (sa case de colonne 1 est reliée à la ligne rouge), de préférence celle du perso.
 * La flèche éteint tous les élémentaires reliés à cette case.
 */
export function departLigne(plateau: Plateau, el: Element, prefere: number | null): number | null {
  const rangees = Array.from({ length: RANGEES }, (_, r) => r).filter((r) => plateau[r][0] === el);
  if (prefere !== null) rangees.sort((a, b) => (b === prefere ? 1 : 0) - (a === prefere ? 1 : 0));
  return rangees.find((r) => relies(plateau, { c: 0, r }).some((k) => k.c === COLONNES - 1)) ?? null;
}

// Tas binaire minimal pour Dijkstra.
class Tas {
  private d: number[] = [];
  private i: number[] = [];
  get taille() { return this.d.length; }
  pousser(d: number, i: number) {
    let n = this.d.length;
    this.d.push(d); this.i.push(i);
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (this.d[p] <= this.d[n]) break;
      [this.d[p], this.d[n]] = [this.d[n], this.d[p]]; [this.i[p], this.i[n]] = [this.i[n], this.i[p]];
      n = p;
    }
  }
  sortir(): [number, number] {
    const haut: [number, number] = [this.d[0], this.i[0]];
    const d = this.d.pop()!, i = this.i.pop()!;
    if (this.d.length) {
      this.d[0] = d; this.i[0] = i;
      let n = 0;
      for (;;) {
        const g = 2 * n + 1, dr = g + 1;
        let m = n;
        if (g < this.d.length && this.d[g] < this.d[m]) m = g;
        if (dr < this.d.length && this.d[dr] < this.d[m]) m = dr;
        if (m === n) break;
        [this.d[m], this.d[n]] = [this.d[n], this.d[m]]; [this.i[m], this.i[n]] = [this.i[n], this.i[m]];
        n = m;
      }
    }
    return haut;
  }
}

/**
 * Chemin d'un élément de la colonne 1 à la colonne 12 qui évite les cases déjà prises par un autre chemin.
 * Coût : 1000 par échange, +20 si la case est celle d'un autre élément encore à faire, +3 par colonne (une case loin
 * demande plus de portée, donc plus d'échanges avant), +1 par case.
 */
function cheminEvitant(plateau: Plateau, el: Element, actifs: Element[], prises: Uint8Array): { cases: number[]; echanges: number; cout: number } | null {
  const cout = (i: number) => {
    if (prises[i]) return Infinity;
    const x = cellule(plateau, i);
    if (x === el) return 1;
    if (x === "neutre") return Infinity;
    return (actifs.includes(x) ? 1021 : 1001) + 3 * (i % COLONNES);
  };
  const dist = new Float64Array(N).fill(Infinity), prec = new Int16Array(N).fill(-1), tas = new Tas();
  for (let r = 0; r < RANGEES; r++) { const i = r * COLONNES, x = cout(i); if (x < Infinity) { dist[i] = x; tas.pousser(x, i); } }
  while (tas.taille) {
    const [d, i] = tas.sortir();
    if (d > dist[i]) continue;
    if (i % COLONNES === COLONNES - 1) {
      const cases: number[] = [];
      for (let x = i; x >= 0; x = prec[x]) cases.unshift(x);
      return { cases, echanges: cases.filter((x) => cellule(plateau, x) !== el).length, cout: d };
    }
    for (const v of voisins(i)) {
      const nd = d + cout(v);
      if (nd < dist[v]) { dist[v] = nd; prec[v] = i; tas.pousser(nd, v); }
    }
  }
  return null;
}

/** Échanges minimum pour un élément seul, sans tenir compte des autres chemins (borne basse, parcours 0-1). */
function resteSeul(plateau: Plateau, el: Element): number {
  const dist = new Array<number>(N).fill(Infinity);
  const cout = (i: number) => { const x = cellule(plateau, i); return x === el ? 0 : x === "neutre" ? Infinity : 1; };
  let niveau: number[] = [], suivant: number[] = [], d = 0;
  for (let r = 0; r < RANGEES; r++) { const i = r * COLONNES, x = cout(i); if (x < Infinity) { dist[i] = x; (x ? suivant : niveau).push(i); } }
  while (niveau.length || suivant.length) {
    if (!niveau.length) { niveau = suivant; suivant = []; d++; continue; }
    const i = niveau.pop()!;
    if (dist[i] !== d) continue;
    for (const v of voisins(i)) { const nd = d + cout(v); if (nd < dist[v]) { dist[v] = nd; (nd === d ? niveau : suivant).push(v); } }
  }
  let m = Infinity;
  for (let r = 0; r < RANGEES; r++) m = Math.min(m, dist[r * COLONNES + COLONNES - 1]);
  return m;
}

export type Plan = { total: number; cout: number; par: Partial<Record<Element, number>>; chemins: Partial<Record<Element, Case[]>> };
function* permutations<T>(t: T[]): Generator<T[]> {
  if (t.length <= 1) { yield t; return; }
  for (let i = 0; i < t.length; i++) for (const reste of permutations([...t.slice(0, i), ...t.slice(i + 1)])) yield [t[i], ...reste];
}
const cache = new Map<string, Plan>();
/**
 * Chemins des éléments restants, sans case commune (une case n'a qu'un élémentaire), au total d'échanges le plus bas.
 * Chaque ordre des éléments est essayé : le premier prend son meilleur chemin, les suivants contournent.
 * Avec un plafond, s'arrête dès qu'on sait que le total ne passera pas dessous (total Infinity, non mis en cache).
 */
export function planifier(plateau: Plateau, actifs: Element[], plafond = Infinity): Plan {
  const cle = actifs.join() + "|" + plateau.map((l) => l.map((x) => x[0]).join("")).join("");
  const connu = cache.get(cle);
  if (connu) return connu;
  const seul = Object.fromEntries(actifs.map((el) => [el, resteSeul(plateau, el)])) as Record<Element, number>;
  const rien: Plan = { total: Infinity, cout: Infinity, par: {}, chemins: {} };
  if (actifs.reduce((n, el) => n + seul[el], 0) >= plafond) return rien;
  let meilleur: Plan = { ...rien, total: plafond };
  // À total égal, le plan le moins coûteux gagne (échanges plus près, moins pris aux autres).
  for (const ordre of permutations(PRIORITE.filter((el) => actifs.includes(el)))) {
    const prises = new Uint8Array(N), plan: Plan = { total: 0, cout: 0, par: {}, chemins: {} };
    let borne = ordre.reduce((n, el) => n + seul[el], 0); // chaque chemin coûte au moins autant que seul
    for (const el of ordre) {
      const res = cheminEvitant(plateau, el, actifs, prises);
      if (!res) { plan.total = Infinity; break; }
      plan.total += res.echanges;
      plan.cout += res.cout;
      borne += res.echanges - seul[el];
      // Au-dessus du meilleur, ou égal au plafond : inutile de continuer (à égalité avec un vrai plan, le coût départage).
      if (borne > meilleur.total || (borne === meilleur.total && meilleur.cout === Infinity)) { plan.total = Infinity; break; }
      plan.par[el] = res.echanges;
      plan.chemins[el] = res.cases.map(versCase);
      for (const i of res.cases) prises[i] = 1;
    }
    const complet = Object.keys(plan.par).length === ordre.length;
    if (complet && (plan.total < meilleur.total || (plan.total === meilleur.total && plan.cout < meilleur.cout))) meilleur = plan;
  }
  if (meilleur.total >= plafond) return rien;
  if (cache.size > 3000) cache.clear();
  cache.set(cle, meilleur);
  return meilleur;
}

export type Option = {
  k: Case;
  gain: number; // échanges restants en moins
  gainAirEau: number;
  gains: Partial<Record<Element, number>>;
  rien?: boolean; // carte inchangée (neutre visé, ou même élément des deux côtés)
  envoie?: Element; // élémentaire utile envoyé en face de l'Œil, pour un échange suivant
  score: number;
};
/**
 * Réserve : la colonne 12 sert aussi de main. L'élémentaire en face de l'Œil est celui qui part dans la case visée ;
 * en retour, la colonne 12 reçoit l'élémentaire de la case visée, qui servira quand l'Œil repassera devant.
 * Valeur d'un élémentaire de plus dans la colonne 12 : 1 s'il en manque (cases à remplir de cet élément moins ceux
 * déjà en colonne 12 hors chemins), 0,2 sinon, 0 pour un élément validé ou un neutre.
 */
// Poids réglés sur des combats simulés avec ces règles (environ 6 sur 10 gagnés en suivant le premier conseil).
export const POIDS = { airEau: 10, reserve: 1, reserveAirEau: 3, peu: 0.2 };
function valeurReserve(plateau: Plateau, actifs: Element[], plan: Plan): (x: Cellule, enPlus: number) => number {
  const surChemin = new Set<number>();
  for (const el of actifs) for (const k of plan.chemins[el] ?? []) surChemin.add(k.r * COLONNES + k.c);
  const manque: Partial<Record<Element, number>> = {};
  for (const el of actifs) manque[el] = plan.par[el] ?? 0;
  for (let r = 0; r < RANGEES; r++) {
    const x = plateau[r][COLONNES - 1];
    if (x !== "neutre" && actifs.includes(x) && !surChemin.has(r * COLONNES + COLONNES - 1)) manque[x]! -= 1;
  }
  return (x, enPlus) => (x === "neutre" || !actifs.includes(x) ? 0
    : manque[x]! - enPlus > 0 ? (x === "air" || x === "eau" ? POIDS.reserveAirEau : POIDS.reserve) : POIDS.peu);
}

/**
 * Échanges possibles à portée. Les deux cases comptent : la case visée reçoit l'élémentaire en face de l'Œil,
 * la colonne 12 reçoit celui de la case visée. Score : 10 par échange restant en moins, +5 de plus s'il avance l'Air
 * ou l'Eau (à finir d'abord pour les soins), plus ce que gagne la réserve de la colonne 12 (voir valeurReserve), plus
 * un peu si le plan devient moins coûteux (échanges plus près). Un échange qui allonge le total n'est pas proposé.
 * Viser un neutre ne change rien à la carte (score 0).
 */
export function optionsEchange(plateau: Plateau, actifs: Element[], oeil: number, portee: number): Option[] {
  const avant = planifier(plateau, actifs);
  const reserve = valeurReserve(plateau, actifs, avant);
  const enFace = plateau[oeil][COLONNES - 1];
  const sortie: Option[] = [];
  for (let r = 0; r < RANGEES; r++) for (let c = 0; c < Math.min(portee, COLONNES); c++) {
    if (c === COLONNES - 1 && r === oeil) continue;
    const x = plateau[r][c];
    if (x === "neutre" || x === enFace) { sortie.push({ k: { c, r }, gain: 0, gainAirEau: 0, gains: {}, rien: true, score: 0 }); continue; }
    const apres = planifier(echanger(plateau, { c, r }, oeil), actifs, avant.total + 1); // seul compte un total égal ou plus bas
    const gain = avant.total === apres.total ? 0 : avant.total - apres.total;
    if (!(gain >= 0)) continue;
    const gains: Partial<Record<Element, number>> = {};
    for (const el of actifs) gains[el] = (avant.par[el] ?? 0) - (apres.par[el] ?? 0);
    // Réserve : x arrive en colonne 12, l'élémentaire en face en part (s'il ne finit pas sur son chemin, compté dans le gain).
    const bilan = reserve(x, 0) - (gain > 0 ? 0 : reserve(enFace, -1));
    sortie.push({
      k: { c, r }, gain, gains, gainAirEau: (gains.air ?? 0) + (gains.eau ?? 0),
      envoie: gain === 0 && reserve(x, 0) >= 1 ? (x as Element) : undefined,
      score: 10 * gain + POIDS.airEau * ((gains.air ?? 0) + (gains.eau ?? 0)) + bilan + (apres.cout < Infinity ? (avant.cout - apres.cout - 1000 * gain) / 100 : 0),
    });
  }
  return sortie.sort((a, b) => b.score - a.score || b.gainAirEau - a.gainAirEau || Number(!!b.rien) - Number(!!a.rien));
}

// Déplacement de l'Œil. Après n échanges, il est à l'étape n d'un cycle de 8 :
// étapes 1 à 4 dans les rangées A à D, étapes 5 à 8 dans E à H, dans le même ordre décalé de 4 rangées.
// L'ordre est tiré au sort au début du combat, puis tous les 8 échanges, parmi ces 24 tirages : variante (1 à 4)
// de chacune des 4 places. À l'étape k, l'Œil va à la place de variante k. Deux tirages du jeu ont un doublon :
// deux places ont la même variante (l'Œil finit sur la dernière) et une variante manque (l'Œil ne bouge pas).
const TIRAGES = [
  [1, 2, 3, 4], [1, 2, 4, 3], [1, 3, 2, 4], [1, 3, 4, 2], [1, 4, 2, 3], [1, 4, 3, 2],
  [2, 1, 3, 4], [2, 1, 4, 3], [4, 1, 2, 3], [1, 1, 3, 2], [1, 1, 2, 4], [3, 1, 4, 2],
  [2, 3, 1, 4], [2, 4, 1, 3], [3, 4, 1, 2], [3, 2, 1, 4], [4, 2, 1, 3], [4, 3, 1, 2],
  [2, 3, 4, 1], [2, 4, 3, 1], [3, 2, 4, 1], [3, 4, 2, 1], [4, 2, 3, 1], [4, 3, 2, 1],
];
function place(tirage: number[], n: number, avant: number | null): number | null {
  const etape = n % 8, k = (etape % 4) + 1;
  let p = -1;
  for (let i = 0; i < 4; i++) if (tirage[i] === k) p = i;
  return p < 0 ? avant : p + (etape >= 4 ? 4 : 0);
}
/**
 * Rangées possibles de l'Œil après n échanges, avec le nombre de tirages qui y mènent, d'après les places déjà vues
 * dans le cycle en cours (positions[i] : rangée après i échanges). Vide : ce qui a été vu ne colle à aucun tirage.
 */
export function prevoirOeil(positions: (number | null | undefined)[], n: number): Map<number, number> {
  const debut = n - (n % 8);
  const possibles = new Map<number, number>();
  for (const t of TIRAGES) {
    let avant = debut > 0 ? positions[debut - 1] ?? null : null, ok = true;
    for (let i = debut; i < n && ok; i++) {
      const p = place(t, i, avant), vu = positions[i];
      if (vu != null && vu !== p) ok = false;
      avant = vu ?? p;
    }
    const p = ok ? place(t, n, avant) : null;
    if (p !== null) possibles.set(p, (possibles.get(p) ?? 0) + 1);
  }
  return possibles;
}

/**
 * Comme optionsEchange, mais quand la prochaine place de l'Œil est sûre, regarde un coup plus loin : les meilleures
 * options gagnent 0,8 × le score du meilleur échange possible juste après. Ainsi un échange qui prépare le suivant passe
 * devant un échange équivalent qui ne prépare rien.
 */
export function echangesConseilles(plateau: Plateau, actifs: Element[], oeil: number, portee: number, prochain: number | null, nb = 6): Option[] {
  const options = optionsEchange(plateau, actifs, oeil, portee);
  if (prochain === null || !options.length) return options;
  const vus = new Map<string, number>();
  const suite = (o: Option) => {
    const carte = echanger(plateau, o.k, oeil);
    const cle = carte.map((l) => l.map((x) => x[0]).join("")).join("");
    if (!vus.has(cle)) vus.set(cle, optionsEchange(carte, actifs, prochain, portee + 1)[0]?.score ?? 0);
    return vus.get(cle)!;
  };
  const tete = options.slice(0, nb).map((o) => ({ ...o, score: o.score + 0.8 * suite(o) }));
  // Une option « rien » sert de référence : ne rien changer et voir le coup suivant.
  const rien = options.find((o) => o.rien);
  if (rien && !tete.some((o) => o.rien)) tete.push({ ...rien, score: 0.8 * suite(rien) });
  return [...tete.sort((a, b) => b.score - a.score), ...options.slice(nb).filter((o) => !tete.some((t) => t.k.c === o.k.c && t.k.r === o.k.r))];
}
