/** Sauvegarde dans un fichier (⚙ → Sauvegardes) et écran Exporter (⚙ → Exporter). */
import { provide } from "../../bridges/registry.js";
import { closeSettingsMenu, openTab, scrollToTop } from "../../bridges/common.js";
import { openBackupPanel } from "./backup-panel.js";
import { showExportScreen, showSubscriptionScreen } from "./export-screen.js";
import { protectStorage, startOnlineBackups } from "./online.js";
import { startSnapshots } from "./snapshots.js";

// `showSubscriptionScreen` : aucun bouton n'y mène pour l'instant (on s'abonne par un lien reçu).
provide({ showExportScreen, showSubscriptionScreen });

document.getElementById("bkopen").addEventListener("click", () => {
  closeSettingsMenu();
  openBackupPanel();
});
document.getElementById("exopen").addEventListener("click", () => {
  closeSettingsMenu();
  openTab("cmp");
  scrollToTop();
});

startSnapshots();
startOnlineBackups();
protectStorage();
