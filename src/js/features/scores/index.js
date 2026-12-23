/** Partitions : éditeur, plein écran, nombre de mesures par ligne. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { setBarsPerLine } from "./bars-per-line.js";
import { openScoreEditor } from "./editor/window.js";
import { readSettings } from "./full-score/settings.js";
import { openFullScore } from "./full-score/window.js";
import { fixGraceSlurs } from "./grace-slurs.js";

exposeToLegacy({
  openFix: openScoreEditor,
  scoreFull: openFullScore,

  // Impression (js/legacy/09-stylet-accords.js)
  abcBreak: setBarsPerLine,
  FSS: readSettings,
});

fixGraceSlurs();
