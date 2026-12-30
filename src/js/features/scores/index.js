/** Partitions : éditeur, plein écran, nombre de mesures par ligne. */
import { provide } from "../../bridges/registry.js";
import { showDraftCard } from "./draft/card.js";
import { openScoreEditor } from "./editor/window.js";
import { openFullScore } from "./full-score/window.js";
import { readSettings, writeSettings } from "./full-score/settings.js";
import { openPrintDialog } from "./print/print-dialog.js";
import { createDiagramList, getChosenPositions, NONE, ON_SCORE, ON_TOP } from "./score-diagrams.js";

const setDiagramPlace = (dg, others = {}) => writeSettings({ ...readSettings(), ...others, dg });

provide({
  openScoreEditor,
  openFullScore,

  // En haut des écrans de morceaux, par js/bridges/screens.js
  showDraftCard,

  // Bouton « 🖨 Imprimer », par js/bridges/tune.js
  openPrintDialog,

  // Sur la fiche du morceau, par js/bridges/tune.js
  scoreDiagrams: {
    isOnTop: () => readSettings().dg === ON_TOP,
    showOnTop: (isShown) => setDiagramPlace(isShown ? ON_TOP : NONE),
    openFullScore(id) {
      setDiagramPlace(ON_SCORE, { ch: true });
      openFullScore(id);
    },
    createList: (tune, abc) => createDiagramList(abc, getChosenPositions(tune)),
  },
});
