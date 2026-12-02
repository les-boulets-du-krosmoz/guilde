import type { GainEtape } from "../data/quetesRepetables";

// XP et kamas d'une étape de quête, comme les calcule le client du jeu (RoleplayManager : getExperienceReward,
// getKamasReward). Le bonus d'XP du perso n'est pas compté. Formule lue dans le client de Dofus 2 : les données de
// Dofus 3 ont les mêmes champs (niveau optimal, durée, ratios), le résultat reste à confirmer en jeu.
const PLAFOND = 1.5; // au-dessus du niveau optimal, le gain suit le niveau du perso jusqu'à 1,5 × l'optimal
const PART_PERSO = 0.7; // ... pour 70 % du gain, les 30 % restants au niveau optimal

const fixe = (niveau: number, duree: number, ratio: number) => ((niveau * (100 + 2 * niveau) ** 2) / 20) * duree * ratio;

export function xpEtape(perso: number, optimal: number, ratio: number, duree: number): number {
  if (perso > optimal) {
    const n = Math.min(perso, optimal * PLAFOND);
    return Math.floor((1 - PART_PERSO) * fixe(optimal, duree, ratio) + PART_PERSO * fixe(n, duree, ratio));
  }
  return Math.floor(fixe(perso, duree, ratio));
}
export function kamasEtape(perso: number, optimal: number, ratio: number, duree: number, auNiveauDuPerso: boolean): number {
  const n = auNiveauDuPerso ? perso : optimal;
  return Math.floor((n * n + 20 * n - 20) * ratio * duree);
}

/** Total d'une quête pour un perso : par étape, la récompense de sa tranche de niveau (s'il y en a plusieurs). */
export function gainsQuete(gains: GainEtape[] | undefined, perso: number): { xp: number; kamas: number; objets: [string, number][] } {
  const vues = new Set<number>();
  let xp = 0, kamas = 0;
  const objets = new Map<string, number>();
  for (const g of gains ?? []) {
    if (vues.has(g.etape) || (g.min !== undefined && perso < g.min) || (g.max !== undefined && perso > g.max)) continue;
    vues.add(g.etape);
    if (g.xp) xp += xpEtape(perso, g.niveau, g.xp, g.duree);
    if (g.kamas) kamas += kamasEtape(perso, g.niveau, g.kamas, g.duree, !!g.kamasPerso);
    for (const [nom, n] of g.objets ?? []) objets.set(nom, (objets.get(nom) ?? 0) + n);
  }
  return { xp, kamas, objets: [...objets.entries()] };
}
