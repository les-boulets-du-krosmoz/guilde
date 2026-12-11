import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { NOM_GUILDE, SLOGAN } from "./lib/guilde";
import { useSession } from "./lib/session";
import { FournisseurStatuts } from "./lib/statuts";
import { reglerComptage, useComptageDesPages } from "./lib/visites";
import { Chargement, Connexion, NonMembre } from "./pages/Acces";
import { NotificationEnregistrement, NotificationFiche } from "./components/Enregistrement";
import { ADRESSE_PREPA, ADRESSE_SITE, estVersionDeTest } from "./lib/environnement";

// Chaque page est un morceau à part, téléchargé seulement quand on l'ouvre (puis gardé par le navigateur).
// Celui de la page demandée part dès l'ouverture du site, en même temps que la connexion, au lieu d'attendre après elle.
const pages = {
  Donjons: { chemins: ["/donjons"], charger: () => import("./pages/Donjons").then((m) => ({ default: m.Donjons })) },
  Archimonstres: { chemins: ["/archimonstres"], charger: () => import("./pages/Archimonstres").then((m) => ({ default: m.Archimonstres })) },
  Songes: { chemins: ["/songes"], charger: () => import("./pages/Songes").then((m) => ({ default: m.Songes })) },
  Brocante: { chemins: ["/brocante"], charger: () => import("./pages/Brocante").then((m) => ({ default: m.Brocante })) },
  Parametres: { chemins: ["/parametres"], charger: () => import("./pages/Parametres").then((m) => ({ default: m.Parametres })) },
  MesMetiers: { chemins: ["/mes-metiers"], charger: () => import("./pages/MesMetiers").then((m) => ({ default: m.MesMetiers })) },
  Calendrier: { chemins: ["/calendrier"], charger: () => import("./pages/Calendrier").then((m) => ({ default: m.Calendrier })) },
  Annonces: { chemins: ["/groupes", "/annonces"], charger: () => import("./pages/Annonces").then((m) => ({ default: m.Annonces })) },
  AvisRecherche: { chemins: ["/avis"], charger: () => import("./pages/Avis").then((m) => ({ default: m.AvisRecherche })) },
  Metiers: { chemins: ["/metiers", "/ordres"], charger: () => import("./pages/Metiers").then((m) => ({ default: m.Metiers })) },
  MonCompte: { chemins: ["/mon-compte"], charger: () => import("./pages/MonCompte").then((m) => ({ default: m.MonCompte })) },
  Personnages: { chemins: ["/personnages"], charger: () => import("./pages/Personnages").then((m) => ({ default: m.Personnages })) },
  Profil: { chemins: ["/perso/"], charger: () => import("./pages/Profil").then((m) => ({ default: m.Profil })) },
  Progression: { chemins: ["/progression"], charger: () => import("./pages/Progression").then((m) => ({ default: m.Progression })) },
  Quetes: { chemins: ["/quetes"], charger: () => import("./pages/Quetes").then((m) => ({ default: m.Quetes })) },
  Statistiques: { chemins: ["/statistiques"], charger: () => import("./pages/Statistiques").then((m) => ({ default: m.Statistiques })) },
  TableauDeBord: { chemins: ["/"], charger: () => import("./pages/TableauDeBord").then((m) => ({ default: m.TableauDeBord })) },
};
const pageDeLAdresse = (chemin: string) =>
  Object.values(pages).find((p) => p.chemins.some((c) => (c === "/" ? chemin === "/" : chemin === c || chemin.startsWith(c.endsWith("/") ? c : c + "/"))));
pageDeLAdresse(window.location.pathname)?.charger().catch(() => {}); // en cas d'échec, lazy réessaiera

const Donjons = lazy(pages.Donjons.charger);
const Archimonstres = lazy(pages.Archimonstres.charger);
const Songes = lazy(pages.Songes.charger);
const Brocante = lazy(pages.Brocante.charger);
const Parametres = lazy(pages.Parametres.charger);
const MesMetiers = lazy(pages.MesMetiers.charger);
const Calendrier = lazy(pages.Calendrier.charger);
const Annonces = lazy(pages.Annonces.charger);
const AvisRecherche = lazy(pages.AvisRecherche.charger);
const Metiers = lazy(pages.Metiers.charger);
const MonCompte = lazy(pages.MonCompte.charger);
const Personnages = lazy(pages.Personnages.charger);
const Profil = lazy(pages.Profil.charger);
const Progression = lazy(pages.Progression.charger);
const Quetes = lazy(pages.Quetes.charger);
const Statistiques = lazy(pages.Statistiques.charger);
const TableauDeBord = lazy(pages.TableauDeBord.charger);


export function App() {
  const { chargement, session, membre } = useSession();

  if (chargement) return <Chargement />;
  if (!session) return <Connexion />;
  if (!membre?.valide) return <NonMembre />;

  return (
    <FournisseurStatuts actif>
      <ComptageDesPages />
      {estVersionDeTest && (
        <p className="bandeau-test" role="note">
          Version de test : ce que vous cochez ici est enregistré pour de vrai. <a href={ADRESSE_SITE}>Revenir au site</a>
        </p>
      )}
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
        {estVersionDeTest
          ? <a className="pied__prepa" href={ADRESSE_SITE}>Revenir au site</a>
          : <a className="pied__prepa" href={ADRESSE_PREPA}>Voir la prochaine version (en test)</a>}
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
