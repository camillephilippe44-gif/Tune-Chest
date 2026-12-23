/** Installer l'appli : bandeau d'invitation et écran « Installer et partager ». */
import { provide } from "../../bridges/registry.js";
import { getActiveTab } from "../../bridges/common.js";
import { showInstallBanner, hideInstallBanner } from "./banner.js";
import { watchInstallPrompt } from "./prompt.js";
import { showInstallScreen } from "./screen.js";

const BANNER_DELAY_MS = 2500;

// Appelé par js/bridges/screens.js quand on ouvre l'onglet « inst ».
provide({ showInstallScreen });

watchInstallPrompt({
  onAvailable() {
    hideInstallBanner();
    showInstallBanner();
    refreshScreen();
  },
  onAccepted: hideInstallBanner,
  onInstalled() {
    hideInstallBanner();
    refreshScreen();
  },
});
setTimeout(showInstallBanner, BANNER_DELAY_MS);

function refreshScreen() {
  if (getActiveTab() === "inst") showInstallScreen();
}
