/**
 * Version de test (« prépa ») : la branche « prepa » sur Vercel garde toujours la même adresse, d'une version à l'autre.
 * Elle partage la base de données de la production : ce qu'on y coche est enregistré pour de vrai.
 */
export const ADRESSE_PREPA = "https://guilde-git-prepa-les-boulets-du-krosmoz.vercel.app";
export const ADRESSE_SITE = "https://guilde-nine.vercel.app";
/** Construit par Vercel pour une version de test (toute branche autre que main). */
export const estVersionDeTest = __ENV_VERCEL__ === "preview";
