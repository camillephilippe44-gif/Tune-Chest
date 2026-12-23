/** Écran Aléatoire (Outils → 🎲) : dé des tonalités, suite tirée au sort, blind test. */
import { provide } from "../../bridges/registry.js";
import { showRandomScreen } from "./screen.js";

// Appelé par js/bridges/screens.js quand on ouvre l'onglet « rnd ».
provide({ showRandomScreen });
