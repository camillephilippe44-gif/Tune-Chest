/** Partitions : éditeur, plein écran, nombre de mesures par ligne. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showDraftCard } from "./draft/card.js";
import { openScoreEditor } from "./editor/window.js";
import { openFullScore } from "./full-score/window.js";
import { fixGraceSlurs } from "./grace-slurs.js";
import { openPrintDialog } from "./print/print-dialog.js";

exposeToLegacy({
  openFix: openScoreEditor,
  scoreFull: openFullScore,

  // En haut des écrans de morceaux, par js/shared/legacy-screens.js
  showDraftCard,

  // Bouton « 🖨 Imprimer », par js/shared/legacy-tune.js
  openPrint: openPrintDialog,
});

fixGraceSlurs();
