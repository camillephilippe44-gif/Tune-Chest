/** Installer l'appli : bandeau d'invitation et écran « Installer et partager ». */
import { exposeToLegacy, getActiveTab } from "../../shared/legacy.js";
import { showInstallBanner, hideInstallBanner } from "./banner.js";
import { watchInstallPrompt } from "./prompt.js";
import { showInstallScreen } from "./screen.js";

const BANNER_DELAY_MS = 2500;

// Appelé par show() (js/legacy/07-catalogue.js) quand on ouvre l'onglet « inst ».
exposeToLegacy({ vInst: showInstallScreen });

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
