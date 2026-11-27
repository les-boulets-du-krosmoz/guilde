import { Link } from "react-router-dom";
import { decouperEtats } from "../data/etats";
import { Etat } from "./Etat";

/** Marque à écrire juste après le nom d'un monstre, dans les textes des guides de boss : il peut tuer d'un coup. */
export const MARQUE_OS = "{os}";

/** Tête de mort dessinée en vectoriel (nette à toutes les tailles) : signale un monstre qui peut tuer d'un coup. */
export function TeteDeMort({ taille = "1em", titre = "Peut tuer d'un coup" }: { taille?: string | number; titre?: string }) {
  return (
    <svg className="tete-de-mort" width={taille} height={taille} viewBox="0 0 16 16" role="img" aria-label={titre}>
      <title>{titre}</title>
      <path
        d="M8 1.2C4.5 1.2 2 3.6 2 6.8c0 1.9.9 3.3 2.2 4.1V13c0 .6.4 1 1 1h5.6c.6 0 1-.4 1-1v-2.1c1.3-.8 2.2-2.2 2.2-4.1 0-3.2-2.5-5.6-6-5.6z"
        fill="#ece6d8" stroke="#1f2033" strokeWidth="1.1" strokeLinejoin="round"
      />
      <circle cx="5.7" cy="7.3" r="1.55" fill="#1f2033" />
      <circle cx="10.3" cy="7.3" r="1.55" fill="#1f2033" />
      <path d="M8 9.3l-.9 1.5h1.8z" fill="#1f2033" />
      <path d="M6.6 12.1v1.7M8 12.1v1.7M9.4 12.1v1.7" stroke="#1f2033" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}

// États sans infobulle dans les guides : la Folie de la Larve de Koutoulou n'a pas les mêmes paliers que celle des avis.
const SANS_INFOBULLE = new Set(["Folie"]);

/** Morceau de texte où chaque état de combat reconnu reçoit son infobulle, comme dans les fiches des avis. */
function avecEtats(texte: string, cle: string) {
  return decouperEtats(texte).map((m, j) =>
    typeof m === "string" ? m : SANS_INFOBULLE.has(m.etat.nom) ? m.texte : <Etat key={`${cle}-${j}`} texte={m.texte} definition={m.etat.definition} />,
  );
}

// Lien vers une autre fiche de boss, écrit « {fiche:slug|Nom affiché} » dans le texte.
const LIEN_FICHE = /\{fiche:([a-z0-9-]+)\|([^}]+)\}/g;

/** Morceau de texte : liens vers d'autres fiches, puis infobulles des états dans le reste. */
function avecLiens(texte: string, cle: string) {
  const out: (string | JSX.Element)[] = [];
  let dernier = 0, n = 0;
  for (const m of texte.matchAll(LIEN_FICHE)) {
    out.push(...avecEtats(texte.slice(dernier, m.index), `${cle}-${n}`));
    out.push(<Link key={`${cle}-lien-${n++}`} to={`/donjons?onglet=guides&boss=${m[1]}`}>{m[2]}</Link>);
    dernier = (m.index ?? 0) + m[0].length;
  }
  out.push(...avecEtats(texte.slice(dernier), `${cle}-${n}`));
  return out;
}

/** Texte d'un guide : « {os} » devient une tête de mort, « {fiche:slug|Nom} » un lien vers cette fiche, les états ont leur infobulle,
 *  une ligne « (à confirmer) » change de couleur. */
export function TexteGuide({ texte: brut }: { texte: string }) {
  // Espace insécable avant « : ; ! ? % » et à l'intérieur des guillemets, pour qu'un « : » ne commence jamais une ligne.
  const texte = brut.replace(/ ([:;!?%»])/g, " $1").replace(/« /g, "« ");
  const contenu = texte.split(MARQUE_OS).flatMap((m, i) => (i === 0 ? avecLiens(m, "0") : [<TeteDeMort key={`os-${i}`} />, ...avecLiens(m, `${i}`)]));
  if (!texte.includes("(à confirmer)")) return <>{contenu}</>;
  return <span className="a-confirmer" title="Information à vérifier en jeu">{contenu}</span>;
}
