/** Démarrage : dernier fichier chargé, il affiche le premier écran. */
import { refreshAdminMenu } from "../../shared/legacy-account.js";
import { setOpenTuneId } from "../../shared/legacy-catalog.js";
import { applyMeters, showLanguage } from "../../shared/legacy-startup.js";
import { openTab } from "../../shared/legacy.js";
import { restorePlace, savePlaceOnExit } from "./last-place.js";

const FIRST_TAB = "cat";

refreshAdminMenu();
applyMeters();
showLanguage();
restorePlace(showFirstScreen);
savePlaceOnExit();

/** Un écran qui échoue ne doit pas empêcher l'appli de s'ouvrir. */
function showFirstScreen(tab = FIRST_TAB) {
  try {
    openTab(tab);
  } catch (error) {
    console.error(error);
    setOpenTuneId(null);
    openTab(FIRST_TAB);
  }
}
