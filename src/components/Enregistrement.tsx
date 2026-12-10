import { fermerNotification, useEtatEnregistrement } from "../lib/enregistrement";
import { changements, fermerNotificationFiche, useNotificationFiche } from "../lib/notificationFiche";

const heure = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const jour = (t: number) => new Date(t).toDateString();
/** « à l'instant », « à 15:32 », « hier à 15:32 » ou « le 3 déc. ». */
function quand(t: number): string {
  if (Date.now() - t < 60_000) return "à l'instant";
  if (jour(t) === jour(Date.now())) return `à ${heure(t)}`;
  if (jour(t) === jour(Date.now() - 86_400_000)) return `hier à ${heure(t)}`;
  return `le ${new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`;
}

/** À côté d'un tableau de cases : envoi en cours, échec, ou date de la dernière modification (comme les métiers). */
export function EtatEnregistrement() {
  const { enCours, echecLe, modifieLe } = useEtatEnregistrement();
  if (enCours > 0) return <span className="enregistrement enregistrement--encours" aria-live="polite">⟳ Enregistrement…</span>;
  if (echecLe) {
    return (
      <span className="enregistrement enregistrement--echec" aria-live="polite" title="Le dernier clic n'a pas été enregistré. L'affichage montre ce qui est vraiment enregistré.">
        ✗ Dernier clic non enregistré ({heure(echecLe)})
      </span>
    );
  }
  if (!modifieLe) return null;
  return (
    <span className="enregistrement enregistrement--ok" aria-live="polite" title="Dernière modification enregistrée. Tout ce qui est affiché est enregistré.">
      ✓ Modifié {quand(modifieLe)}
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
