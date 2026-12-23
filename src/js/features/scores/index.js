/** Partitions : éditeur, plein écran, nombre de mesures par ligne. */
import { provide } from "../../bridges/registry.js";
import { showDraftCard } from "./draft/card.js";
import { openScoreEditor } from "./editor/window.js";
import { openFullScore } from "./full-score/window.js";
import { openPrintDialog } from "./print/print-dialog.js";

provide({
  openScoreEditor,
  openFullScore,

  // En haut des écrans de morceaux, par js/bridges/screens.js
  showDraftCard,

  // Bouton « 🖨 Imprimer », par js/bridges/tune.js
  openPrintDialog,
});
