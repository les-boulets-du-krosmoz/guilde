import { type Dofus, type Prerequis, type Quete } from "../data/dofus";
import { TOUTES_LES_QUETES } from "../data/series";
import type { MetierMembre, Personnage } from "./types";

const INDEX = new Map(TOUTES_LES_QUETES.map((q) => [q.id, q]));

const estExterne = (id: string) => id.startsWith("externe:");

/** Prérequis de type quête suivis sur le site (les externes sont seulement affichés). */
function parents(q: Quete): string[] {
  return q.prerequis.flatMap((p) => (p.type === "quete" && !estExterne(p.queteId) ? [p.queteId] : []));
}

/** Quêtes qu'un personnage peut faire maintenant : non terminées, et toutes leurs quêtes prérequises sont faites. */
export function quetesDisponibles(dofus: Dofus, faites: Set<string>): Quete[] {
  return dofus.quetes.filter((q) => !faites.has(q.id) && parents(q).every((p) => faites.has(p)));
}

/**
 * Toutes les quêtes à avoir terminées avant `id`, récursivement, toutes branches confondues. Les données ne changent
 * pas : chaque résultat est gardé (l'affichage d'une série en demandait des centaines, et décocher les recalculait
 * pour toutes les quêtes du site). Résultat en lecture seule, partagé.
 */
const ANCETRES = new Map<string, ReadonlySet<string>>();
export function ancetres(id: string): ReadonlySet<string> {
  const connu = ANCETRES.get(id);
  if (connu) return connu;
  const res = new Set<string>();
  ANCETRES.set(id, res); // posé avant de descendre : une boucle dans les données s'arrête ici au lieu de tourner sans fin
  const q = INDEX.get(id);
  if (q) for (const p of parents(q)) {
    res.add(p);
    for (const a of ancetres(p)) res.add(a);
  }
  return res;
}

/** Toutes les quêtes qui dépendent de `id`. */
export function descendants(id: string): Set<string> {
  return new Set(TOUTES_LES_QUETES.filter((q) => ancetres(q.id).has(id)).map((q) => q.id));
}

/** Cocher une quête coche aussi tout ce qui la précède. */
export function cocher(faites: Set<string>, id: string): Set<string> {
  return new Set([...faites, id, ...ancetres(id)]);
}

/** Décocher une quête décoche aussi tout ce qui en dépend. */
export function decocher(faites: Set<string>, id: string): Set<string> {
  const retirees = descendants(id);
  retirees.add(id);
  return new Set([...faites].filter((q) => !retirees.has(q)));
}

/**
 * Index de la quête sur laquelle le personnage travaille (la première non terminée).
 * Vaut dofus.quetes.length quand tout est terminé (Dofus obtenu).
 */
export function etapeActuelle(dofus: Dofus, faites: Set<string>): number {
  const i = dofus.quetes.findIndex((q) => !q.facultative && !faites.has(q.id));
  return i === -1 ? dofus.quetes.length : i;
}

export const dofusObtenu = (dofus: Dofus, faites: Set<string>) =>
  dofus.quetes.length > 0 && etapeActuelle(dofus, faites) === dofus.quetes.length;

/** Avancement hors quêtes facultatives : [terminées, total]. */
export function avancement(dofus: Dofus, faites: Set<string>): [number, number] {
  const obligatoires = dofus.quetes.filter((q) => !q.facultative);
  return [obligatoires.filter((q) => faites.has(q.id)).length, obligatoires.length];
}

// ---------- Affichage des prérequis ----------

export type EtatPrerequis = {
  etat: "ok" | "manque" | "info";
  texte: string;
  detail: string;
  /** Lien vers la page métier : seulement si quelqu'un d'autre peut aider. */
  lien?: string;
  /** Combat tactique de la dernière quête du succès demandé : étiquette « Tactique solo » avec sa fiche. */
  tactique?: { adversaire: string; quete: string };
  /** Succès ou objets à avoir, regroupés sur une ligne : chacun en vert si le perso l'a déjà. */
  groupe?: "succes" | "objet";
  elements?: { texte: string; ok: boolean }[];
};

/** Ce que le site sait de ce que le perso a obtenu (succès ou objet) : undefined = le site ne le suit pas. */
export type Acquis = (genre: "succes" | "objet", nom: string) => boolean | undefined;

const norme = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// Succès du jeu nommés autrement que la série du site (le site garde l'ancien nom du succès de l'Ocre), et sous-succès
// d'une série : obtenus à coup sûr quand la série est terminée (« D'Incarnam à Astrub » les demande).
const ALIAS_SUCCES: Record<string, string> = {
  [norme("Ocre d'ambre")]: "ocre",
  [norme("En route pour l'aventure")]: "argente",
  [norme("Un citoyen modèle")]: "argente",
};

/** Série du site qui donne ce succès (son succès du jeu) ou cet objet (« Dofus Émeraude » : la série Émeraude). */
export function serieQuiDonne(genre: "succes" | "objet", nom: string, series: Dofus[]): Dofus | undefined {
  const n = norme(nom);
  if (genre === "objet") return series.find((d) => norme(`Dofus ${d.nom}`) === n);
  return series.find((d) => d.succes && norme(d.succes) === n) ?? series.find((d) => d.id === ALIAS_SUCCES[n]);
}

/** Regroupe sur une ligne les succès (sans combat tactique) et les objets qui se suivent. */
export function regrouperPrerequis(etats: EtatPrerequis[]): EtatPrerequis[] {
  const sortie: EtatPrerequis[] = [];
  for (const e of etats) {
    const prec = sortie[sortie.length - 1];
    if (e.groupe && prec?.groupe === e.groupe && !e.tactique && !prec.tactique) {
      prec.elements!.push(...e.elements!);
      prec.etat = prec.elements!.every((x) => x.ok) ? "ok" : "info";
      if (e.detail && !prec.detail) prec.detail = e.detail;
    } else {
      sortie.push(e.groupe && !e.tactique ? { ...e, texte: e.groupe === "succes" ? "Succès" : "Posséder", elements: [...e.elements!] } : e);
    }
  }
  return sortie;
}

export function evaluerPrerequis(
  p: Prerequis,
  perso: Personnage,
  metiers: MetierMembre[],
  acquis: Acquis = () => undefined,
): EtatPrerequis | null {
  const aConfirmer = p.verifie ? "" : "à confirmer";
  switch (p.type) {
    case "quete":
      if (!estExterne(p.queteId)) return null; // l'ordre des quêtes suffit
      return { etat: "info", texte: `Quête « ${p.libelle ?? p.queteId.replace("externe:", "")} »`, detail: aConfirmer };
    case "niveau": {
      const ok = perso.niveau >= p.niveau;
      return { etat: ok ? "ok" : "manque", texte: `Niveau ${p.niveau}`, detail: ok ? "" : perso.niveau ? `actuellement ${perso.niveau}` : "niveau non renseigné" };
    }
    case "metier": {
      const candidats = p.metier === "au_choix" ? metiers : metiers.filter((m) => m.metier === p.metier);
      const meilleur = candidats.reduce<MetierMembre | null>((a, m) => (!a || m.niveau > a.niveau ? m : a), null);
      const ok = !!meilleur && meilleur.niveau >= p.niveau;
      const libelle = p.metier === "au_choix" ? `Un métier niveau ${p.niveau}` : `${p.metier} niveau ${p.niveau}`;
      const actuel = meilleur ? `actuellement ${meilleur.metier} ${meilleur.niveau}` : "non renseigné";
      const detail = [ok ? "" : actuel, p.personnel && !ok ? "à monter toi-même" : "", aConfirmer].filter(Boolean).join(", ");
      const lien =
        !ok && !p.personnel
          ? p.metier === "au_choix"
            ? `/metiers?min=${p.niveau}`
            : `/metiers/${encodeURIComponent(p.metier)}?min=${p.niveau}`
          : undefined;
      return { etat: ok ? "ok" : "manque", texte: libelle, detail, lien };
    }
    // Vert seulement si le site sait que le perso l'a (série terminée) ; sinon neutre, jamais « manquant » :
    // un membre peut avoir le succès sans avoir coché ses quêtes sur le site.
    case "succes":
    case "objet": {
      const ok = acquis(p.type, p.nom) === true;
      return {
        etat: ok ? "ok" : "info", texte: p.type === "succes" ? `Succès « ${p.nom} »` : `Posséder : ${p.nom}`, detail: aConfirmer,
        groupe: p.type, elements: [{ texte: p.nom, ok }],
        ...(p.type === "succes" && p.tactique ? { tactique: { adversaire: p.tactique, quete: p.queteTactique ?? p.nom } } : {}),
      };
    }
    case "texte":
      return { etat: "info", texte: p.description, detail: aConfirmer };
  }
}

