/** Écran Aide : mode d'emploi avec recherche. Les textes sont dans data/help.js (FR et EN). */
import { exposeToLegacy, goToTab } from "../../shared/legacy.js";
import { setHelpSearch, showHelpScreen } from "./screen.js";

exposeToLegacy({
  // Appelé par show() (js/legacy/07-catalogue.js) quand on ouvre l'onglet « help ».
  vHelp: showHelpScreen,
  // Appelé par le menu ⚙ et par la recherche globale.
  openHelpScreen(searchText = "") {
    setHelpSearch(searchText);
    goToTab("help");
  },
});
