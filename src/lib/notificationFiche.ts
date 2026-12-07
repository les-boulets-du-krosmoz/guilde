import { useSyncExternalStore } from "react";
import type { Fiche } from "./alignement";

/**
 * Notification « fiche mise à jour » quand cocher une quête d'alignement ou d'ordre change la fiche du perso.
 * Une seule à la fois, remplacée sur place : si l'on enchaîne les clics, elle garde la fiche d'avant le premier clic
 * et montre le changement total (« alignement 50 → 58 »), puis disparaît quelques secondes après le dernier clic.
 */

export type NotificationFiche = { cle: string; nom: string; avant: Fiche; apres: Fiche };

const DUREE = 6000;
let actuelle: NotificationFiche | null = null;
let minuteur: ReturnType<typeof setTimeout> | undefined;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());

export function fermerNotificationFiche() {
  clearTimeout(minuteur);
  actuelle = null;
  prevenir();
}

export function annoncerFiche(cle: string, nom: string, avant: Fiche, apres: Fiche) {
  const depart = actuelle?.cle === cle ? actuelle.avant : avant;
  clearTimeout(minuteur);
  actuelle = { cle, nom, avant: depart, apres };
  if (!changements(actuelle).length) actuelle = null; // revenu à la fiche du départ : plus rien à dire
  else minuteur = setTimeout(fermerNotificationFiche, DUREE);
  prevenir();
}

const camp = (f: Fiche) => (f.alignement === "Bonta" || f.alignement === "Brâkmar" ? f.alignement : null);

/** Ce qui change entre les deux fiches, en mots. */
export function changements({ avant, apres }: Pick<NotificationFiche, "avant" | "apres">): string[] {
  const sortie: string[] = [];
  if (camp(avant) !== camp(apres)) sortie.push(camp(apres) ? `rejoint ${camp(apres)}` : "redevient neutre");
  const na = camp(avant) ? avant.niveau_quete_alignement ?? 0 : 0;
  const nb = camp(apres) ? apres.niveau_quete_alignement ?? 0 : 0;
  if (na !== nb) sortie.push(`alignement ${na} → ${nb}`);
  const ra = avant.ordre ? avant.rang_ordre ?? 0 : 0;
  const rb = apres.ordre ? apres.rang_ordre ?? 0 : 0;
  if ((avant.ordre ?? null) !== (apres.ordre ?? null)) sortie.push(apres.ordre ? `ordre ${apres.ordre}${rb ? ` (rang ${rb})` : ""}` : "ordre retiré");
  else if (ra !== rb) sortie.push(`rang ${ra} → ${rb}`);
  return sortie;
}

function abonner(f: () => void) {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}

export function useNotificationFiche(): NotificationFiche | null {
  return useSyncExternalStore(abonner, () => actuelle);
}
