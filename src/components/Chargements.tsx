/**
 * Trois façons d'attendre, selon ce qui manque :
 * - toute la page : le logo de la guilde qui reprend ses couleurs sous une vague (ChargementLogo) ;
 * - un bloc de la page (une carte, une liste) : sa forme en gris qui scintille (Squelette), pour que rien ne saute à l'arrivée ;
 * - une petite valeur (un compteur, une ligne d'état) : un anneau qui tourne (Tourniquet).
 * Le texte « Chargement… » reste lu par les lecteurs d'écran.
 */

/** Toute la page attend. Rien ne s'affiche avant 300 ms : un chargement rapide ne fait pas clignoter le logo. */
export function ChargementLogo({ texte = "Chargement…" }: { texte?: string }) {
  return (
    <div className="chargement" role="status">
      <span className="sr-only">{texte}</span>
      <span className="chargement-logo" aria-hidden="true">
        <img className="chargement-logo__fond" src="/logo.webp" alt="" width={88} height={88} />
        <span className="chargement-logo__eau"><img src="/logo.webp" alt="" width={88} height={88} /></span>
      </span>
    </div>
  );
}

/** Un bloc attend : des lignes grises à sa place. `hauteur` pour imiter des cartes (liste de quêtes). */
export function Squelette({ lignes = 3, hauteur, texte = "Chargement…" }: { lignes?: number; hauteur?: number; texte?: string }) {
  return (
    <div className="squelette" role="status" aria-busy="true">
      <span className="sr-only">{texte}</span>
      {Array.from({ length: lignes }, (_, i) => (
        <span key={i} className="squelette__ligne" aria-hidden="true"
          style={hauteur ? { height: hauteur } : { width: `${[92, 78, 64, 85, 70][i % 5]}%` }} />
      ))}
    </div>
  );
}

/** Une petite valeur attend. Avec `texte` visible à côté, ou seul (le texte reste pour les lecteurs d'écran). */
export function Tourniquet({ texte = "Chargement", visible = false }: { texte?: string; visible?: boolean }) {
  return (
    <span className="tourniquet" role="status">
      <span className="tourniquet__anneau" aria-hidden="true" />
      {visible ? <span>{texte}</span> : <span className="sr-only">{texte}</span>}
    </span>
  );
}
