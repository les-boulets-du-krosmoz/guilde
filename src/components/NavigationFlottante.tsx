import { useEffect, useState } from "react";

/**
 * Boutons en bas de l'écran sur une longue liste de quêtes : aller à l'étape en cours, ou remonter au choix des
 * quêtes. Ils n'apparaissent qu'une fois la liste commencée (en haut de page, ils ne serviraient à rien).
 * Tant qu'ils sont là, les notifications du bas montent d'un cran pour ne pas les cacher (classe sur <body>).
 */
export function NavigationFlottante({ etape }: { etape?: { libelle: string; aller: () => void } }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const verifier = () => {
      const liste = document.getElementById("liste-des-quetes");
      setVisible(!!liste && liste.getBoundingClientRect().top < 0);
    };
    verifier();
    window.addEventListener("scroll", verifier, { passive: true });
    window.addEventListener("resize", verifier);
    return () => {
      window.removeEventListener("scroll", verifier);
      window.removeEventListener("resize", verifier);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("avec-navigation-flottante", visible);
    return () => document.body.classList.remove("avec-navigation-flottante");
  }, [visible]);

  if (!visible) return null;
  return (
    <nav className="navigation-flottante" aria-label="Se déplacer dans la liste">
      {etape && (
        <button type="button" className="bouton navigation-flottante__bouton" onClick={etape.aller}>
          <span aria-hidden="true">📍</span>{etape.libelle}
        </button>
      )}
      <button type="button" className="bouton navigation-flottante__bouton"
        onClick={() => document.getElementById("haut-des-quetes")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
        <span aria-hidden="true">↑</span>Choix des quêtes
      </button>
    </nav>
  );
}
