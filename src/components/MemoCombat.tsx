import type { ReactNode } from "react";
import { TeteDeMort, TexteGuide } from "./TeteDeMort";

// Mémo d'une fiche de boss : l'essentiel à lire avant de lancer le combat, toujours visible en haut de la fiche.
// Icônes vectorielles sans rond autour. Les couleurs passent par les variables du site (--rouge, --vert, --or) :
// les modes daltoniens les remplacent d'eux-mêmes (vert → bleu, rouge → vermillon).

const CONTOUR = "#1f2033";

/** « ! » rouge épais : ce qu'il faut savoir avant le combat. */
export function IconeASavoir({ taille = "1.25em" }: { taille?: string | number }) {
  return (
    <svg className="icone-memo icone-memo--savoir" width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.1 2.2c0-.8.6-1.4 1.4-1.4h3c.8 0 1.4.6 1.4 1.4l-.8 7.7c-.1.8-.7 1.3-1.4 1.3H7.3c-.7 0-1.3-.5-1.4-1.3z" stroke={CONTOUR} strokeWidth="0.9" strokeLinejoin="round" />
      <circle cx="8" cy="13.6" r="2.2" stroke={CONTOUR} strokeWidth="0.9" />
    </svg>
  );
}

/** Bouclier vert, comme l'état invulnérable en jeu : affiché à gauche des PV d'un boss invulnérable au début du combat. */
export function IconeInvulnerable({ taille = "1.1em" }: { taille?: string | number }) {
  return (
    <svg className="icone-memo icone-memo--invulnerable" width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true">
      <path className="icone-memo__bouclier" d="M8 .6 2 2.9v4.5c0 3.7 2.5 6.5 6 8 3.5-1.5 6-4.3 6-8V2.9z" stroke={CONTOUR} strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  );
}

/** Le même bouclier barré d'un trait rouge : comment rendre le boss vulnérable. */
export function IconeVulnerable({ taille = "1.25em" }: { taille?: string | number }) {
  return (
    <svg className="icone-memo icone-memo--vulnerable" width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true">
      <path className="icone-memo__bouclier" d="M8 .6 2 2.9v4.5c0 3.7 2.5 6.5 6 8 3.5-1.5 6-4.3 6-8V2.9z" stroke={CONTOUR} strokeWidth="0.9" strokeLinejoin="round" />
      {/* Trait sombre sous le trait rouge : il reste visible même quand rouge et vert se confondent. */}
      <path d="M2 14 14 2" stroke={CONTOUR} strokeWidth="3.2" strokeLinecap="round" />
      <path className="icone-memo__barre" d="M2 14 14 2" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Ampoule : un conseil. */
export function IconeConseil({ taille = "1.25em" }: { taille?: string | number }) {
  return (
    <svg className="icone-memo icone-memo--conseil" width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.1c-2.8 0-4.9 2.1-4.9 4.7 0 1.7.9 2.9 1.9 3.8.5.5.8 1 .8 1.6v.5h4.4v-.5c0-.6.3-1.1.8-1.6 1-.9 1.9-2.1 1.9-3.8 0-2.6-2.1-4.7-4.9-4.7z" stroke={CONTOUR} strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M6 12.6h4v1.1c0 .7-.5 1.2-1.2 1.2H7.2c-.7 0-1.2-.5-1.2-1.2z" fill="#9a9488" stroke={CONTOUR} strokeWidth="0.8" />
    </svg>
  );
}

export type Memo = { tue?: string[]; vulnerable?: string[]; aSavoir?: string[]; conseil?: string[] };

/** Vrai si la fiche a au moins un bloc de mémo (les fiches sans mémo gardent l'ancienne présentation). */
export const aUnMemo = (m: Memo) => Boolean(m.tue?.length || m.vulnerable?.length || m.aSavoir?.length || m.conseil?.length);

function Bloc({ icone, titre, lignes: brutes, classe, sansTete = false }: { icone: ReactNode; titre: string; lignes?: string[]; classe: string; sansTete?: boolean }) {
  if (!brutes?.length) return null;
  // Dans « Ce qui tue », la tête de mort du titre suffit : pas de « {os} » répété après chaque monstre.
  const lignes = sansTete ? brutes.map((l) => l.replaceAll("{os}", "")) : brutes;
  return (
    <section className={`memo__bloc ${classe}`}>
      <span className="memo__icone">{icone}</span>
      <h3>{titre}</h3>
      {/* Une ligne qui commence par « - » est une sous-ligne de la précédente (une énumération). */}
      <ul>{lignes.map((l, k) => l.startsWith("- ")
        ? <li key={k} className="memo__sous"><TexteGuide texte={l.slice(2)} /></li>
        : <li key={k}><TexteGuide texte={l} /></li>)}</ul>
    </section>
  );
}

/** Le conseil ne s'affiche que sur une fiche relue : il doit venir d'un joueur qui a fait le combat. */
export function MemoCombat({ memo, relu }: { memo: Memo; relu: boolean }) {
  return (
    <div className="memo" aria-label="L'essentiel avant le combat">
      <Bloc classe="memo__bloc--tue" icone={<TeteDeMort taille="1.25em" titre="Ce qui tue" />} titre="Ce qui tue" lignes={memo.tue} sansTete />
      <Bloc classe="memo__bloc--vulnerable" icone={<IconeVulnerable />} titre="Rendre vulnérable" lignes={memo.vulnerable} />
      <Bloc classe="memo__bloc--savoir" icone={<IconeASavoir />} titre="À savoir" lignes={memo.aSavoir} />
      {relu && <Bloc classe="memo__bloc--conseil" icone={<IconeConseil />} titre="Conseil" lignes={memo.conseil} />}
    </div>
  );
}
