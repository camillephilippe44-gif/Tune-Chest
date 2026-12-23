/** Entraînement sur un morceau : une partie en boucle, ou des phrases à rejouer. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { createPanel } from "./panel.js";
import { isOpen, toggle } from "./state.js";

// Pour la carte d'un morceau, par le pont js/shared/legacy-tune.js.
exposeToLegacy({ Training: { createPanel, isOpen, toggle } });
