/** « Ce que je vois dans le Live » : chacun choisit, pour chaque titre, ce qui s'affiche. */
import { provide } from "../../bridges/registry.js";
import { createChoice, openChoice } from "./choice.js";
import { createContent } from "./content.js";
import { createDefaultKinds, createDefaults } from "./defaults.js";
import { createScore, drawScores, reserveScores } from "./scores.js";

// Appelés par js/bridges/live-view.js
provide({
  liveView: {
    createContent,
    createChoice,
    createDefaultKinds,
    createDefaults,
    createScore,
    drawScores,
    openChoice,
    reserveScores,
  },
});
