/** Échanges hors de l'appli : lien reçu, presse-papier, répertoire de groupe publié sur le web. */
import { provide } from "../../bridges/registry.js";
import { importFromText, openAddressLink } from "./links.js";
import { drawSubscriptionCard } from "./subscription-card.js";
import { checkForUpdate } from "./subscription.js";

const STARTUP_DELAY_MS = 700;

provide({
  // Bouton 📥 (js/features/messages/)
  importFromText,
  // Écran Répertoire de groupe (js/features/backup/)
  drawSubscriptionCard,
});

window.addEventListener("hashchange", openAddressLink);
setTimeout(() => {
  openAddressLink();
  checkForUpdate();
}, STARTUP_DELAY_MS);
