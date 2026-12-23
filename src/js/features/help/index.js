/** Écran Aide : mode d'emploi avec recherche. Les textes sont dans data/help.js (FR et EN). */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { setHelpSearch, showHelpScreen } from "./screen.js";

provide({
  // Appelé par js/bridges/screens.js quand on ouvre l'onglet « help ».
  showHelpScreen,
  // Appelé par le menu ⚙ et par la recherche globale.
  openHelpScreen(searchText = "") {
    setHelpSearch(searchText);
    goToTab("help");
  },
});
