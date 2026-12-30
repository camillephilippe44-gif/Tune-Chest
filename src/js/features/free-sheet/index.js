/** Grille libre d'un set du groupe, d'une chanson ou d'un morceau. */
import { provide } from "../../bridges/registry.js";
import { chooseGridKind } from "./kind-menu.js";
import { listPieces, takePieces } from "./pieces.js";
import { chooseMySheet, openMySheet } from "./my-sheets.js";
import { listSheetsToDecide } from "./ownership/proposals.js";
import { drawSheetScores } from "./score-block.js";
import { saveScoreBlock } from "./score-editing.js";
import { createSheet } from "./sheet-view.js";
import { createSetSheet } from "./set-sheet.js";
import { createSheetChoice } from "./sheet-choice.js";
import { findShownSheet, hasFreeSheet } from "./subject.js";
import { openFreeSheet } from "./window.js";

provide({
  // Groupe et chansons (js/bridges/band.js, js/bridges/songs.js)
  openFreeSheet,
  createFreeSheet: createSheet,
  createSetSheet,
  createSheetChoice,
  findShownSheet,
  listSheetsToDecide,

  // Mes feuilles libres, et parties d'une feuille (js/bridges/live-view.js)
  openMySheet,
  chooseMySheet,
  saveFreeScore: saveScoreBlock,
  drawSheetScores,
  listSheetPieces: listPieces,
  takeSheetPieces: takePieces,

  // Morceaux et grilles en mesures (js/features/grids/)
  hasFreeSheet,
  chooseGridKind,
});
