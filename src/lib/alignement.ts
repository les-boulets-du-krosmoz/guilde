import { SERIES_ALIGNEMENT } from "../data/series";
import type { Dofus, Quete } from "../data/dofus";
import { ORDRES } from "../data/constantes";
import type { Personnage } from "./types";
import { ancetres } from "./quetes";
import { annoncerFiche } from "./notificationFiche";

// Quêtes d'alignement et apprentissages d'ordre : la fiche du perso (camp, niveau d'alignement, ordre, rang) fait foi.
// Dans les données du jeu, la quête n° n d'un camp demande un niveau d'alignement de n − 1 et la quête n − 1 :
// niveau N ⇔ quêtes 1 à N faites. L'apprentissage du rang r d'un ordre demande un alignement d'au moins 20 × r et
// le rang r − 1 : rang R ⇔ apprentissages 1 à R faits. Ces quêtes se déduisent donc de la fiche, et les cocher la met
// à jour. Les cases restent enregistrées (date de l'activité), mais ne comptent plus. Les quêtes annexes d'un camp
// (sans niveau requis) restent des cases comme les autres.

export type Camp = "Bonta" | "Brâkmar";
export type Fiche = Pick<Personnage, "alignement" | "niveau_quete_alignement" | "ordre" | "rang_ordre">;

const SERIE_DU_CAMP: Record<Camp, string> = { Bonta: "align-bonta", "Brâkmar": "align-brakmar" };
const SERIE_DE_L_ORDRE: Record<string, string> = {
  "Cœur Vaillant": "align-coeur-vaillant", "Esprit Salvateur": "align-esprit-salvateur", "Œil Attentif": "align-oeil-attentif",
  "Cœur Saignant": "align-coeur-saignant", "Esprit Malsain": "align-esprit-malsain", "Œil Putride": "align-oeil-assassin",
};
/** Séries d'ordre : affichées dans la série de leur camp, plus en onglets à part. */
export const SERIES_D_ORDRE = new Set(Object.values(SERIE_DE_L_ORDRE));
export const campDeLaSerie = (serieId: string) => (Object.entries(SERIE_DU_CAMP).find(([, s]) => s === serieId)?.[0] ?? null) as Camp | null;
/** Toutes les quêtes d'alignement et d'ordre commencent par « al » (alb-, alk-, alcs-…) : un seul préfixe pour les charger. */
export const PREFIXE_ALIGNEMENT = "al";

const QUETES_DE = (id: string) => SERIES_ALIGNEMENT.find((s) => s.id === id)?.quetes ?? [];
const CHAINE: Record<Camp, Quete[]> = {
  Bonta: QUETES_DE("align-bonta").filter((q) => q.numero !== undefined).sort((a, b) => a.numero! - b.numero!),
  "Brâkmar": QUETES_DE("align-brakmar").filter((q) => q.numero !== undefined).sort((a, b) => a.numero! - b.numero!),
};
const APPRENTISSAGES: Record<string, Quete[]> = Object.fromEntries(Object.entries(SERIE_DE_L_ORDRE).map(([o, s]) => [o, QUETES_DE(s)]));

type Regle = { genre: "niveau"; camp: Camp; niveau: number } | { genre: "rang"; camp: Camp; ordre: string; rang: number };
const REGLES = new Map<string, Regle>();
for (const camp of ["Bonta", "Brâkmar"] as Camp[]) {
  for (const q of CHAINE[camp]) REGLES.set(q.id, { genre: "niveau", camp, niveau: q.numero! });
  for (const ordre of ORDRES[camp]) APPRENTISSAGES[ordre]?.forEach((q, i) => REGLES.set(q.id, { genre: "rang", camp, ordre, rang: i + 1 }));
}
/** La quête se déduit-elle de la fiche ? */
export const suitLaFiche = (id: string) => REGLES.has(id);

export const campDe = (f: Fiche | null | undefined): Camp | null => (f?.alignement === "Bonta" || f?.alignement === "Brâkmar" ? f.alignement : null);
const niveauDe = (f: Fiche) => Math.max(0, Math.min(100, f.niveau_quete_alignement ?? 0));
/** Ordre de la fiche s'il est bien un ordre de son camp. */
export const ordreDe = (f: Fiche | null | undefined) => {
  const camp = campDe(f);
  return camp && f?.ordre && ORDRES[camp].includes(f.ordre) ? f.ordre : null;
};
const rangDe = (f: Fiche) => (ordreDe(f) ? Math.max(0, Math.min(5, f.rang_ordre ?? 0, Math.floor(niveauDe(f) / 20))) : 0);

/** Quêtes faites : celles qui se déduisent de la fiche sont remplacées par ce que dit la fiche. */
export function avecFiche(faites: Set<string>, f: Fiche | null | undefined): Set<string> {
  const sortie = new Set([...faites].filter((id) => !REGLES.has(id)));
  const camp = campDe(f);
  if (!f || !camp) return sortie;
  for (const q of CHAINE[camp].slice(0, niveauDe(f))) sortie.add(q.id);
  const ordre = ordreDe(f);
  if (ordre) for (const q of APPRENTISSAGES[ordre].slice(0, rangDe(f))) sortie.add(q.id);
  return sortie;
}

/** La fiche dit-elle que la quête est faite ? undefined pour une quête qui ne se déduit pas de la fiche. */
export function faiteSelonFiche(id: string, f: Fiche | null | undefined): boolean | undefined {
  if (!REGLES.has(id)) return undefined;
  return avecFiche(new Set(), f).has(id);
}

/** Fiche après avoir coché (fait = false) ou décoché (fait = true) une quête qui suit la fiche. null : impossible. */
function apres(f: Fiche, r: Regle, fait: boolean): Fiche | null {
  let camp = campDe(f);
  if (!camp) {
    if (fait) return null;
    camp = r.camp; // un neutre rejoint le camp de la quête
  } else if (r.camp !== camp) return null;
  let niveau = campDe(f) ? niveauDe(f) : 0;
  let ordre = campDe(f) ? ordreDe(f) : null;
  let rang = campDe(f) ? rangDe(f) : 0;
  if (r.genre === "niveau") niveau = fait ? r.niveau - 1 : Math.max(niveau, r.niveau);
  else if (fait) {
    rang = r.rang - 1;
    if (rang === 0) ordre = null; // décocher le premier apprentissage : plus d'ordre choisi
  } else {
    if (ordre && ordre !== r.ordre && rang > 0) return null; // déjà dans un autre ordre
    ordre = r.ordre;
    rang = Math.max(rang, r.rang);
    niveau = Math.max(niveau, 20 * r.rang);
  }
  rang = Math.min(rang, Math.floor(niveau / 20));
  return { alignement: camp, niveau_quete_alignement: niveau, ordre, rang_ordre: ordre && rang > 0 ? rang : null };
}

const memeFiche = (a: Fiche, b: Fiche) =>
  a.alignement === b.alignement && (a.niveau_quete_alignement ?? 0) === (b.niveau_quete_alignement ?? 0) &&
  (a.ordre ?? null) === (b.ordre ?? null) && (a.rang_ordre ?? null) === (b.rang_ordre ?? null);

export type Bascule =
  | { genre: "rien" } // la quête ne touche pas la fiche
  | { genre: "refus"; raison: string }
  | { genre: "fiche"; fiche: Fiche; confirmation?: string };

/**
 * Effet sur la fiche de cocher ou décocher une quête. Une quête annexe qui demande une quête de la chaîne
 * fait monter le niveau comme si on cochait cette quête (comme partout, cocher coche les étapes d'avant).
 * Une confirmation est demandée quand un neutre rejoint un camp, ou quand le rang baisse.
 */
export function bascule(f: Fiche, faites: Set<string>, id: string, fait: boolean, nom: string): Bascule {
  const r = REGLES.get(id);
  let suivante: Fiche | null = f;
  if (r) suivante = apres(f, r, fait);
  else if (!fait) {
    // Quête annexe : les quêtes de la chaîne qu'elle demande et qui ne sont pas faites.
    for (const a of [...ancetres(id)].filter((x) => REGLES.has(x) && !faites.has(x))) suivante = suivante && apres(suivante, REGLES.get(a)!, false);
  }
  if (!suivante) {
    const camp = campDe(f);
    if (r && camp && r.camp !== camp) return { genre: "refus", raison: `Quête réservée aux ${r.camp === "Bonta" ? "Bontariens" : "Brâkmariens"} : ${nom} est ${camp === "Bonta" ? "bontarien" : "brâkmarien"}.` };
    if (r?.genre === "rang") return { genre: "refus", raison: `${nom} est déjà dans l'ordre ${ordreDe(f)} : pour en changer, modifie sa fiche dans Mon compte.` };
    return { genre: "refus", raison: "Impossible de cocher cette quête." };
  }
  if (memeFiche(f, suivante)) return { genre: "rien" };
  const avant = { camp: campDe(f), rang: rangDe(f), ordre: ordreDe(f) };
  const rang = suivante.rang_ordre ?? 0;
  let confirmation: string | undefined;
  if (!avant.camp) confirmation = `${nom} est neutre. Cocher cette quête le fait rejoindre ${suivante.alignement} (niveau d'alignement ${suivante.niveau_quete_alignement}). Continuer ?`;
  else if (rang < avant.rang && avant.ordre)
    confirmation = `Le rang de ${nom} dans l'ordre ${avant.ordre} passera de ${avant.rang} à ${rang}${rang === 0 && suivante.ordre === null ? ", et l'ordre sera retiré de sa fiche" : ""}. Continuer ?`;
  return { genre: "fiche", fiche: suivante, confirmation };
}

/**
 * Série d'un camp vue par un perso : les quêtes du camp, avec l'apprentissage de son ordre juste après les quêtes 20,
 * 40, 60, 80 et 100. Sans ordre choisi : les premiers apprentissages des trois ordres, après la quête 20 (en cocher un
 * choisit l'ordre). Les apprentissages ne bloquent pas la suite de la chaîne : ils sont facultatifs pour l'étape en cours.
 */
export function serieDuCamp(serie: Dofus, ordre: string | null | undefined): Dofus {
  const camp = campDeLaSerie(serie.id);
  if (!camp) return serie;
  const choisi = ordre && ORDRES[camp].includes(ordre) ? ordre : null;
  const quetes: Quete[] = [];
  for (const q of serie.quetes) {
    quetes.push(q);
    if (q.numero === undefined || q.numero % 20 !== 0) continue;
    const rang = q.numero / 20;
    const ordres = choisi ? [choisi] : rang === 1 ? ORDRES[camp] : [];
    for (const o of ordres) {
      const a = APPRENTISSAGES[o]?.[rang - 1];
      if (a) quetes.push({ ...a, dofus: serie.id, facultative: true, rangOrdre: { ordre: o, rang } });
    }
  }
  return { ...serie, quetes };
}

/**
 * Avant de cocher (fait = false) ou décocher (fait = true) une quête : la nouvelle fiche, après confirmation si besoin.
 * false : refusé (quête de l'autre camp…) ou annulé. undefined : la fiche ne change pas. Un changement est annoncé
 * par une notification (src/lib/notificationFiche.ts).
 */
export function demanderFiche(f: Fiche | null | undefined, faites: Set<string>, id: string, fait: boolean, nom: string, persoId: string): Fiche | undefined | false {
  if (!f) return suitLaFiche(id) ? false : undefined;
  const b = bascule(f, faites, id, fait, nom || "Ce personnage");
  if (b.genre === "rien") return undefined;
  if (b.genre === "refus") {
    window.alert(b.raison);
    return false;
  }
  if (b.confirmation && !window.confirm(b.confirmation)) return false;
  annoncerFiche(persoId, nom || "ce personnage", f, b.fiche); // la fiche change : on le dit (une notification à la fois)
  return b.fiche;
}
