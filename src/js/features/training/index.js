/** Entraînement sur un morceau : une partie en boucle, ou des phrases à rejouer. */
import { provide } from "../../bridges/registry.js";
import { createPanel } from "./panel.js";
import { isOpen, toggle } from "./state.js";

// Pour la carte d'un morceau (js/bridges/tune.js).
provide({ training: { createPanel, isOpen, toggle } });
