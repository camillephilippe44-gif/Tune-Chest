/** Échanges hors de l'appli : lien reçu, presse-papier. */
import { provide } from "../../bridges/registry.js";
import { importFromText, openAddressLink } from "./links.js";

const STARTUP_DELAY_MS = 700;

provide({
  // Bouton 📥 (js/features/messages/)
  importFromText,
});

window.addEventListener("hashchange", openAddressLink);
setTimeout(openAddressLink, STARTUP_DELAY_MS);
