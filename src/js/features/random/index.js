/** Écran Aléatoire (Outils → 🎲) : dé des tonalités, suite tirée au sort, blind test. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showRandomScreen } from "./screen.js";

// Appelé par show() (js/legacy/07-catalogue.js) quand on ouvre l'onglet « rnd ».
exposeToLegacy({ vRnd: showRandomScreen });
