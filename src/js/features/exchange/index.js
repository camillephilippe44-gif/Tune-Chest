/** Échanges hors de l'appli : lien reçu, presse-papier, répertoire de groupe publié sur le web. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { importFromText, openAddressLink } from "./links.js";
import { drawSubscriptionCard } from "./subscription-card.js";
import { checkForUpdate } from "./subscription.js";

const STARTUP_DELAY_MS = 700;

exposeToLegacy({
  // Bouton 📥 (js/legacy/12-comptes-communaute.js)
  impAny: importFromText,
  // Écran Répertoire de groupe (js/features/backup/)
  vAbo: drawSubscriptionCard,
});

window.addEventListener("hashchange", openAddressLink);
setTimeout(() => {
  openAddressLink();
  checkForUpdate();
}, STARTUP_DELAY_MS);
