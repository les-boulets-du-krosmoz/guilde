import { fermerNotification, useEtatEnregistrement } from "../lib/enregistrement";
import { changements, fermerNotificationFiche, useNotificationFiche } from "../lib/notificationFiche";

const heure = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** À côté d'un tableau de cases : l'affichage est-il à jour, et depuis quand ? */
export function EtatEnregistrement() {
  const { enCours, echecLe, aJourDepuis } = useEtatEnregistrement();
  if (enCours > 0) return <span className="enregistrement enregistrement--encours" aria-live="polite">⟳ Enregistrement…</span>;
  if (echecLe) {
    return (
      <span className="enregistrement enregistrement--echec" aria-live="polite" title="Le dernier clic n'a pas été enregistré. L'affichage montre ce qui est vraiment enregistré.">
        ✗ Dernier clic non enregistré ({heure(echecLe)})
      </span>
    );
  }
  if (!aJourDepuis) return null;
  return (
    <span className="enregistrement enregistrement--ok" aria-live="polite" title="Tout ce qui est affiché est enregistré.">
      ✓ À jour depuis {heure(aJourDepuis)}
    </span>
  );
}

/** Notification d'échec d'enregistrement, en bas de l'écran, jusqu'à ce qu'on la ferme. */
export function NotificationEnregistrement() {
  const { notification } = useEtatEnregistrement();
  if (!notification) return null;
  return (
    <div className="notification-echec" role="alert">
      <span>{notification}</span>
      <button type="button" className="lien-bouton" onClick={fermerNotification}>Fermer</button>
    </div>
  );
}

/** Fiche du perso mise à jour en cochant une quête d'alignement : une seule notification, remplacée sur place. */
export function NotificationFiche() {
  const n = useNotificationFiche();
  if (!n) return null;
  return (
    <div className="notification-fiche" role="status" aria-live="polite">
      <span>Fiche de {n.nom} mise à jour : {changements(n).join(", ")}.</span>
      <button type="button" className="lien-bouton" onClick={fermerNotificationFiche} aria-label="Fermer">✕</button>
    </div>
  );
}
