import { useSyncExternalStore } from "react";

/**
 * Enregistrement des cases à cocher (succès, quêtes) : l'écran change tout de suite, la requête part ensuite.
 *
 * Une seule requête à la fois par case (clé). Mode « dernier » : si l'on reclique pendant l'envoi, seul le dernier
 * état voulu part ensuite (la requête doit donc envoyer un état complet, pas un changement). Mode « file » : chaque
 * clic part dans l'ordre (pour les changements groupés, comme cocher une quête et ses étapes précédentes).
 *
 * En cas d'échec, les clics suivants sur la même case sont abandonnés, puis `siEchec` recharge l'état réel
 * une fois tous les envois terminés. L'état global (en cours, échec, à jour depuis) alimente l'indicateur
 * à côté des tableaux et la notification d'échec.
 */

export type EtatEnregistrement = {
  /** Cases dont l'envoi est en cours. */
  enCours: number;
  /** Heure du dernier échec, tant qu'aucun enregistrement n'a réussi depuis. */
  echecLe: number | null;
  /**
   * Dernière modification des cases affichées : date relue en base au chargement (dernière case cochée), puis heure de
   * chaque enregistrement réussi. Pas l'heure du chargement : « à jour depuis 15 h 32 » disait seulement quand la page
   * avait été ouverte.
   */
  modifieLe: number | null;
  /** Message de la notification d'échec, jusqu'à ce qu'on la ferme. */
  notification: string | null;
};

type Tache = { envoi: () => Promise<void>; siEchec?: () => Promise<void> | void };

let etat: EtatEnregistrement = { enCours: 0, echecLe: null, modifieLe: null, notification: null };
const abonnes = new Set<() => void>();
const files = new Map<string, Tache[]>();
const enVol = new Set<string>();
let attentes: (() => void)[] = [];

function maj(changement: Partial<EtatEnregistrement>) {
  etat = { ...etat, ...changement };
  abonnes.forEach((f) => f());
}

export function enregistrer(cle: string, envoi: () => Promise<void>, siEchec?: () => Promise<void> | void, mode: "dernier" | "file" = "dernier") {
  const file = files.get(cle) ?? [];
  if (mode === "dernier") file.length = 0;
  file.push({ envoi, siEchec });
  files.set(cle, file);
  if (!enVol.has(cle)) void vider(cle);
}

async function vider(cle: string) {
  enVol.add(cle);
  maj({ enCours: etat.enCours + 1 });
  let echec: Tache | null = null;
  try {
    const file = files.get(cle) ?? [];
    while (file.length) {
      const tache = file.shift()!;
      try {
        await tache.envoi();
        maj({ echecLe: null, modifieLe: Date.now() });
      } catch (e) {
        echec = tache;
        file.length = 0;
        console.warn("Enregistrement échoué :", cle, e);
        maj({
          echecLe: Date.now(),
          notification: "Une modification n'a pas été enregistrée (connexion coupée ?). L'affichage est remis à jour : refais ton dernier clic.",
        });
      }
    }
  } finally {
    files.delete(cle);
    enVol.delete(cle);
    maj({ enCours: etat.enCours - 1 });
    if (enVol.size === 0) { attentes.forEach((r) => r()); attentes = []; }
  }
  if (echec?.siEchec) {
    await attendreEnregistrements();
    try { await echec.siEchec(); } catch { /* l'affichage reste tel quel */ }
  }
}

/** Se résout quand plus aucun envoi n'est en cours. */
export function attendreEnregistrements(): Promise<void> {
  return enVol.size === 0 ? Promise.resolve() : new Promise((r) => attentes.push(r));
}

/** Données chargées : date de leur dernière modification en base (null si inconnue, rien n'est alors affiché). */
export function indiquerDerniereModification(date: string | null | undefined) {
  const t = date ? Date.parse(date) : NaN;
  maj({ modifieLe: Number.isNaN(t) ? null : t, echecLe: null });
}

export function fermerNotification() {
  maj({ notification: null });
}

function abonner(f: () => void) {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}

export function useEtatEnregistrement(): EtatEnregistrement {
  return useSyncExternalStore(abonner, () => etat);
}
