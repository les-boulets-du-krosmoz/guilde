import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Dofus } from "../data/dofus";
import { Tourniquet } from "./Chargements";

/**
 * Avancée d'une série pour le perso affiché : null tant que ses quêtes ne sont pas lues (indicateur de chargement),
 * « autre-camp » pour la série d'alignement de l'autre camp (rien à faire, pas de « 0 / 100 »).
 */
export type Progres = { fait: number; total: number } | "autre-camp" | null;

/** Le Dofus de la série : son icône du jeu, sinon un œuf dessiné à ses couleurs. */
export function Oeuf({ serie, taille = 18 }: { serie: Pick<Dofus, "couleur" | "accent" | "image">; taille?: number }) {
  if (serie.image) return <img className="oeuf" src={serie.image} alt="" width={taille} height={taille} loading="lazy" decoding="async" />;
  return (
    <svg className="oeuf" width={taille} height={taille * 1.2} viewBox="0 0 50 60" aria-hidden="true">
      <path d="M25 3C13 3 5 22 5 36c0 12 9 21 20 21s20-9 20-21C45 22 37 3 25 3z" fill={serie.couleur} stroke={serie.accent ?? "var(--trait-fort)"} strokeWidth="3" />
    </svg>
  );
}

function Avancee({ progres, estDofus }: { progres: Progres; estDofus: boolean }) {
  if (progres === null) return <span className="carte-serie__avancee"><Tourniquet /></span>;
  if (progres === "autre-camp") return <span className="carte-serie__avancee">Autre camp</span>;
  const { fait, total } = progres;
  if (total > 0 && fait === total) return <span className="carte-serie__avancee vert">{estDofus ? "Obtenu" : "Terminée"} ✓</span>;
  return (
    <>
      <span className="carte-serie__avancee">{fait} / {total}</span>
      <span className="carte-serie__barre" aria-hidden="true"><span style={{ width: `${total ? (fait / total) * 100 : 0}%` }} /></span>
    </>
  );
}

/** Une carte du catalogue : œuf, nom, avancée. Un bouton (`onClick`), ou un lien vers une autre page (`lien`). */
export function CarteSerie({ serie, progres, estDofus, onClick, lien, detail }: {
  serie: Pick<Dofus, "nom" | "couleur" | "accent" | "image">; progres?: Progres; estDofus: boolean; onClick?: () => void; lien?: string; detail?: string;
}) {
  const contenu = (
    <>
      {/* L'œuf seulement pour les Dofus : une série de Frigost ou un camp n'en est pas un. */}
      {estDofus && <Oeuf serie={serie} taille={30} />}
      <span className="carte-serie__texte">
        <span className="carte-serie__nom">{serie.nom}</span>
        {detail && <span className="carte-serie__detail">{detail}</span>}
        {progres !== undefined && <Avancee progres={progres} estDofus={estDofus} />}
      </span>
    </>
  );
  if (lien) return <Link className="carte-serie" to={lien}>{contenu}</Link>;
  return <button type="button" className="carte-serie" onClick={onClick}>{contenu}</button>;
}

const enCours = (p: Progres) => p !== null && p !== "autre-camp" && p.fait > 0 && p.fait < p.total;

/**
 * Catalogue d'une catégorie (Dofus, Frigost, Alignement) : une carte par série avec l'avancée du perso.
 * En haut, les séries commencées et pas finies (on en suit souvent plusieurs à la fois, quand une étape bloque) ;
 * puis les groupes de la catégorie (Primordiaux / Autres Dofus, Bonta / Brâkmar…).
 * `fin` : cartes ajoutées au dernier groupe (le Kaliptus, qui n'est pas une série de quêtes).
 */
export function CatalogueSeries({ series, progres, estDofus, onChoix, fin }: {
  series: Dofus[]; progres: (d: Dofus) => Progres; estDofus: boolean; onChoix: (d: Dofus) => void; fin?: ReactNode;
}) {
  const avec = series.map((d) => ({ d, p: progres(d) }));
  const commencees = avec.filter((x) => enCours(x.p));
  const reste = avec.filter((x) => !enCours(x.p));
  const nomGroupe = (d: Dofus) => d.groupe ?? (series.some((s) => s.primordial) ? (d.primordial ? "Primordiaux" : estDofus ? "Autres Dofus" : "Autres") : "");
  const groupes = [...new Set(reste.map((x) => nomGroupe(x.d)))];
  const carte = ({ d, p }: { d: Dofus; p: Progres }) => <CarteSerie key={d.id} serie={d} progres={p} estDofus={estDofus} onClick={() => onChoix(d)} />;
  return (
    <div className="catalogue">
      {commencees.length > 0 && (
        <section>
          <h2 className="catalogue__groupe">En cours</h2>
          <div className="catalogue__grille">{commencees.map(carte)}</div>
        </section>
      )}
      {groupes.map((g, i) => (
        <section key={g || "series"}>
          {(g || commencees.length > 0) && <h2 className="catalogue__groupe">{g || "Les autres séries"}</h2>}
          <div className="catalogue__grille">
            {reste.filter((x) => nomGroupe(x.d) === g).map(carte)}
            {i === groupes.length - 1 && fin}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Changer de série sans revenir au catalogue : une liste déroulante du système (lisible et pratique sur mobile),
 * posée en transparence sur le ▾ du titre. Chaque choix porte l'avancée du perso.
 */
export function ChoixSerie({ series, actif, progres, estDofus, onChoix, libelle }: {
  series: Dofus[]; actif: Dofus; progres: (d: Dofus) => Progres; estDofus: boolean; onChoix: (d: Dofus) => void; libelle: string;
}) {
  const texte = (d: Dofus) => {
    const p = progres(d);
    if (p === null) return d.nom;
    if (p === "autre-camp") return `${d.nom} · autre camp`;
    return `${d.nom} · ${p.total > 0 && p.fait === p.total ? (estDofus ? "obtenu" : "terminée") : `${p.fait} / ${p.total}`}`;
  };
  const commencees = series.filter((d) => enCours(progres(d)));
  const reste = series.filter((d) => !enCours(progres(d)));
  return (
    <span className="choix-serie">
      <span className="choix-serie__fleche" aria-hidden="true">▾</span>
      <select aria-label={libelle} value={actif.id} onChange={(e) => { const d = series.find((s) => s.id === e.target.value); if (d) onChoix(d); }}>
        {commencees.length > 0 && <optgroup label="En cours">{commencees.map((d) => <option key={d.id} value={d.id}>{texte(d)}</option>)}</optgroup>}
        {commencees.length > 0 ? <optgroup label="Les autres">{reste.map((d) => <option key={d.id} value={d.id}>{texte(d)}</option>)}</optgroup>
          : reste.map((d) => <option key={d.id} value={d.id}>{texte(d)}</option>)}
      </select>
    </span>
  );
}
