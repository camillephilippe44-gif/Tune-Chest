/** Sauvegarde dans un fichier (⚙ → Sauvegardes) et écran Exporter (⚙ → Exporter). */
import { closeSettingsMenu, exposeToLegacy, openTab, scrollToTop } from "../../shared/legacy.js";
import { openBackupPanel } from "./backup-panel.js";
import { showExportScreen, showSubscriptionScreen } from "./export-screen.js";
import { protectStorage, startOnlineBackups } from "./online.js";
import { startSnapshots } from "./snapshots.js";

// Appelés par js/shared/legacy-screens.js : onglets « cmp » et « grp ».
exposeToLegacy({ vCmp: showExportScreen, vGrp: showSubscriptionScreen });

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
