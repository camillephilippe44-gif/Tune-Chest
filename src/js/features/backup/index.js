/** Sauvegarde dans un fichier (⚙ → Sauvegardes) et écran Exporter (⚙ → Exporter). */
import { provide } from "../../bridges/registry.js";
import { closeSettingsMenu, openTab, scrollToTop } from "../../bridges/common.js";
import { openBackupPanel } from "./backup-panel.js";
import { showExportScreen } from "./export-screen.js";
import { protectStorage, startOnlineBackups } from "./online.js";
import { startSnapshots } from "./snapshots.js";

provide({ showExportScreen });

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
