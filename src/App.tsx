import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { NOM_GUILDE, SLOGAN } from "./lib/guilde";
import { useSession } from "./lib/session";
import { FournisseurStatuts } from "./lib/statuts";
import { reglerComptage, useComptageDesPages } from "./lib/visites";
import { Chargement, Connexion, NonMembre } from "./pages/Acces";
import { NotificationEnregistrement, NotificationFiche } from "./components/Enregistrement";

// Chaque page est un morceau à part, téléchargé seulement quand on l'ouvre (puis gardé par le navigateur).
const Donjons = lazy(() => import("./pages/Donjons").then((m) => ({ default: m.Donjons })));
const Archimonstres = lazy(() => import("./pages/Archimonstres").then((m) => ({ default: m.Archimonstres })));
const Songes = lazy(() => import("./pages/Songes").then((m) => ({ default: m.Songes })));
const Brocante = lazy(() => import("./pages/Brocante").then((m) => ({ default: m.Brocante })));
const Parametres = lazy(() => import("./pages/Parametres").then((m) => ({ default: m.Parametres })));
const MesMetiers = lazy(() => import("./pages/MesMetiers").then((m) => ({ default: m.MesMetiers })));
const Calendrier = lazy(() => import("./pages/Calendrier").then((m) => ({ default: m.Calendrier })));
const Annonces = lazy(() => import("./pages/Annonces").then((m) => ({ default: m.Annonces })));
const AvisRecherche = lazy(() => import("./pages/Avis").then((m) => ({ default: m.AvisRecherche })));
const Metiers = lazy(() => import("./pages/Metiers").then((m) => ({ default: m.Metiers })));
const MonCompte = lazy(() => import("./pages/MonCompte").then((m) => ({ default: m.MonCompte })));
const Personnages = lazy(() => import("./pages/Personnages").then((m) => ({ default: m.Personnages })));
const Profil = lazy(() => import("./pages/Profil").then((m) => ({ default: m.Profil })));
const Progression = lazy(() => import("./pages/Progression").then((m) => ({ default: m.Progression })));
const Quetes = lazy(() => import("./pages/Quetes").then((m) => ({ default: m.Quetes })));
const Statistiques = lazy(() => import("./pages/Statistiques").then((m) => ({ default: m.Statistiques })));
const TableauDeBord = lazy(() => import("./pages/TableauDeBord").then((m) => ({ default: m.TableauDeBord })));

export function App() {
  const { chargement, session, membre } = useSession();

  if (chargement) return <Chargement />;
  if (!session) return <Connexion />;
  if (!membre?.valide) return <NonMembre />;

  return (
    <FournisseurStatuts actif>
      <ComptageDesPages />
      <Nav />
      <NotificationFiche />
      <NotificationEnregistrement />
      <Suspense fallback={<Chargement />}>
      <Routes>
        <Route path="/" element={<TableauDeBord />} />
        <Route path="/personnages" element={<Personnages />} />
        <Route path="/perso/:id" element={<Profil />} />
        <Route path="/metiers" element={<Metiers />} />
        <Route path="/metiers/:metier" element={<Metiers />} />
        <Route path="/quetes" element={<Quetes />} />
        <Route path="/quetes/:persoId" element={<Quetes />} />
        <Route path="/groupes" element={<Annonces />} />
        <Route path="/mes-metiers" element={<MesMetiers />} />
        <Route path="/parametres" element={<Parametres />} />
        <Route path="/brocante" element={<Brocante />} />
        <Route path="/songes" element={<Songes />} />
        <Route path="/archimonstres" element={<Archimonstres />} />
        <Route path="/donjons" element={<Donjons />} />
        <Route path="/ordres" element={<Metiers />} />
        <Route path="/ordres/:ordre" element={<Metiers />} />
        <Route path="/calendrier" element={<Calendrier />} />
        <Route path="/annonces" element={<Navigate to="/groupes" replace />} />
        <Route path="/avis" element={<AvisRecherche />} />
        <Route path="/avis/:persoId" element={<AvisRecherche />} />
        <Route path="/progression" element={<Progression />} />
        <Route path="/mon-compte" element={<MonCompte />} />
        <Route path="/statistiques" element={<Statistiques />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      <footer className="pied">
        {NOM_GUILDE} — {SLOGAN.charAt(0).toLowerCase() + SLOGAN.slice(1)}
        <span className="pied__version">Version {__VERSION_SITE__}</span>
      </footer>
    </FournisseurStatuts>
  );
}

/** Compte les pages ouvertes, une fois connecté (rien n'est envoyé sur la personne). */
function ComptageDesPages() {
  const { membre } = useSession();
  reglerComptage(!membre?.hors_statistiques); // avant le comptage de la page, dans le même rendu
  useComptageDesPages();
  return null;
}
