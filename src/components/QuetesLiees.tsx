import { QUETES_DONJONS, type QueteLieeDonjon } from "../data/quetesDonjons";
import { ouEstLaQuete, TOUTES_LES_QUETES } from "../data/series";
import { donjonDuBoss } from "../data/succesDonjons";

const norme = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// Une quête liée qui porte le nom d'une étape d'une série du site (ex. une quête d'un Dofus primordial) est la même quête :
// on reprend l'identifiant de l'étape, pour qu'elle soit cochée aux deux endroits.
const ETAPES_PAR_NOM = new Map(TOUTES_LES_QUETES.map((q) => [norme(q.nom), q.id]));
// Quête du Tour du monde ou d'Emma Tom Pouce : c'est l'étape de ce donjon dans la série (vaincre le Rasboul chez Emma
// = la quête « Tour à tour »). On reprend l'identifiant de l'étape : cocher l'une coche l'autre.
const etapeDeSerie = (serie: string, donjon: string) =>
  TOUTES_LES_QUETES.find((e) => e.dofus === serie && donjonDuBoss(e.nom)?.nom === donjon)?.id;
const resoudre = (donjon: string, q: QueteLieeDonjon): QueteLieeDonjon => {
  const etape = q.serie ? etapeDeSerie(q.serie, donjon) : undefined;
  if (etape) return { ...q, id: etape };
  return q.id.startsWith("dql-") && ETAPES_PAR_NOM.has(norme(q.nom)) ? { ...q, id: ETAPES_PAR_NOM.get(norme(q.nom))! } : q;
};
const RESOLUES: Record<string, QueteLieeDonjon[]> = Object.fromEntries(Object.entries(QUETES_DONJONS).map(([d, l]) => [d, l.map((q) => resoudre(d, q))]));

export const quetesLiees = (donjon: string | undefined) => (donjon ? RESOLUES[donjon] ?? [] : []);
/** Identifiants de toutes les quêtes liées (pour savoir lesquelles un personnage a faites). */
export const TOUS_IDS_LIEES = [...new Set(Object.values(RESOLUES).flat().map((q) => q.id))];

/**
 * Quêtes liées à un donjon (un objectif demande de vaincre son boss), à cocher pour le personnage.
 * Seulement l'essentiel pour préparer la sortie : nom, niveau, ce qu'il faut faire dans ce donjon.
 */
/** Série et numéro d'étape d'une quête liée (« Dofus Sylvestre, étape 21 », « Brâkmar n° 87 »), pour comprendre d'où vient sa case. */
function origine(id: string): string | null {
  const o = ouEstLaQuete(id);
  if (!o) return null;
  const rang = o.quete.numero ?? o.serie.quetes.findIndex((x) => x.id === id) + 1;
  const nom = o.categorie.estDofus ? `Dofus ${o.serie.nom}` : o.serie.nom;
  return o.quete.numero !== undefined ? `${nom} n° ${rang}` : `${nom}, étape ${rang}`;
}

/** Camp d'une quête d'alignement (« Bonta » ou « Brâkmar ») ; null pour une quête accessible à tous. */
export function campDe(id: string): string | null {
  const o = ouEstLaQuete(id);
  return o && o.serie.id.startsWith("align-") ? (o.serie.groupe ?? null) : null;
}
/**
 * Une quête d'alignement d'un autre camp (ou d'un camp quand on est neutre) n'est pas réalisable par ce personnage.
 * Un perso sans alignement est neutre.
 */
export const realisablePar = (alignement: string | null | undefined) => (id: string) => {
  const c = campDe(id);
  return !c || c === (alignement || "Neutre");
};
/**
 * Compteur d'un donjon : seulement les quêtes que le personnage peut faire. Une quête d'un autre camp cochée en base
 * (perso qui a changé de camp, série cochée en bloc) ne compte ni dans les faites ni dans le total.
 */
export function compterLiees(liste: QueteLieeDonjon[], faites: Set<string>, alignement: string | null | undefined) {
  const faisables = liste.filter((q) => realisablePar(alignement)(q.id));
  return { faites: faisables.filter((q) => faites.has(q.id)).length, total: faisables.length };
}

export function QuetesLiees({ donjon, faites, modifiable, onBasculer, bossVaincu, boss, alignement }: {
  donjon: string;
  faites: Set<string>;
  modifiable: boolean;
  onBasculer: (queteId: string, faite: boolean) => void;
  /** Le boss du donjon est-il marqué vaincu (étape ou succès « Vaincre ») ? null = on ne sait pas. */
  bossVaincu?: boolean | null;
  boss?: string;
  /** Alignement du personnage : les quêtes d'un autre camp sont marquées d'une croix (non réalisables). */
  alignement?: string | null;
}) {
  const liste = quetesLiees(donjon);
  if (!liste.length) return null;
  const realisable = realisablePar(alignement);
  const { faites: nb, total } = compterLiees(liste, faites, alignement);
  // Croisement avec le donjon : une quête qui demande de vaincre ce boss, cochée alors que le boss n'est pas marqué vaincu.
  const aVerifier = (q: (typeof liste)[number]) =>
    bossVaincu === false && faites.has(q.id) && !!boss && q.objectif.toLowerCase().includes(`vaincre ${boss.toLowerCase()}`);
  return (
    <div className="quetes-liees">
      <span className="quetes-liees__titre">
        Quêtes liées <span className={nb === total ? "vert" : "discret"}>({nb} / {total})</span>
        {boss && bossVaincu != null && <span className="discret"> · {boss} {bossVaincu ? "vaincu ✓" : "pas encore vaincu"}</span>}
      </span>
      <ul>
        {liste.map((q) => (
          <li key={q.id} className={!realisable(q.id) ? "quetes-liees--impossible" : faites.has(q.id) ? "quetes-liees--faite" : ""}>
            {realisable(q.id) ? (
              <label className="case">
                <input type="checkbox" checked={faites.has(q.id)} disabled={!modifiable} onChange={() => onBasculer(q.id, !faites.has(q.id))} />
                <span className="quetes-liees__nom">{q.nom}</span>
              </label>
            ) : (
              <span className="case" title={`Réservée aux personnages de ${campDe(q.id)} : ce personnage ne peut pas la faire.`}>
                <span className="quetes-liees__croix" aria-hidden="true">✗</span>
                <span className="quetes-liees__nom">{q.nom}<span className="sr-only"> (non réalisable : réservée à {campDe(q.id)})</span></span>
              </span>
            )}
            <span className="discret-taille">niv. {q.niveau}{origine(q.id) && <> · {origine(q.id)}</>}</span>
            {aVerifier(q) && (
              <span className="quetes-liees__alerte" title="Cette case vient de la série indiquée (cochée avec les étapes précédentes, par exemple). Décoche-la si tu ne l'as pas faite.">
                ⚠ cochée, mais {boss} n'est pas encore marqué vaincu : à vérifier
              </span>
            )}
            {/* Ce qu'il faut faire dans ce donjon, avec la salle : affiché au survol de la quête (ou quand sa case a le focus) */}
            <ul className="quetes-liees__infobulle" role="tooltip">
              {q.objectif.split(" ; ").map((a, k) => {
                const [action, salle] = a.split(" · ");
                return <li key={k}>{action}{salle && <strong className="quetes-liees__salle"> · {salle}</strong>}</li>;
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
