import { useEffect, useState } from "react";

/** Vrai tant que la requête média correspond (suit le redimensionnement et la rotation du téléphone). */
export function useMedia(requete: string): boolean {
  const [ok, setOk] = useState(() => typeof window !== "undefined" && window.matchMedia(requete).matches);
  useEffect(() => {
    const m = window.matchMedia(requete);
    const suivre = () => setOk(m.matches);
    suivre();
    m.addEventListener("change", suivre);
    return () => m.removeEventListener("change", suivre);
  }, [requete]);
  return ok;
}

/** Écran trop étroit pour un panneau à côté d'une grille (même seuil que le CSS de l'annuaire). */
export const ECRAN_ETROIT = "(max-width: 1000px)";
