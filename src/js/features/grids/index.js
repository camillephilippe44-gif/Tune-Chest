/**
 * Grilles d'accords en mesures : onglet « Grilles », éditeur, plein écran, et dessin d'une grille
 * partout ailleurs (suites, chansons, grilles libres, catalogues des autres musiciens).
 */
import { provide } from "../../bridges/registry.js";
import { getActiveTab, getTunes, saveData } from "../../bridges/common.js";
import { clipboard } from "./editor/clipboard.js";
import { openActionSheet } from "./action-sheet.js";
import { linkGridToTune, writeScoreOnGrid } from "./create/complete-draft.js";
import { openNewGrid } from "./create/new-grid.js";
import { fitGrids, watchGrids } from "./drawing/auto-fit.js";
import { createBarGrid } from "./drawing/bar-grid.js";
import { createChordLabel, createRest } from "./drawing/chord-label.js";
import {
  createDiagonalBar,
  createSplitIcon,
  isCounterclockwise,
  splitBar,
} from "./drawing/diagonal-bar.js";
import { createPlaceMark, findTouchedPlace } from "./drawing/chosen-place.js";
import { createGridMark, createOriginBadge } from "./drawing/origin-badge.js";
import { addGrid, openGridEditor } from "./editor/window.js";
import { openGridViewer } from "./full-screen/viewer.js";
import {
  applyMeter,
  BY_HAND,
  getGridKey,
  getOrigin,
  isFilled,
  listGrids,
  listPublicGrids,
  removeEmptyGrids,
  setGrids,
} from "./model/tune-grids.js";
import { getUsualPosition } from "./habits.js";
import { openGridOutput } from "./print/output-dialog.js";
import { listChordEvents } from "./playback/chord-events.js";
import { clearCursor, showCursor } from "./playback/cursor.js";
import { previewChord } from "./playback/preview.js";
import { alignChords } from "./score/align-chords.js";
import { getDisplayedAbc } from "./score/displayed-abc.js";
import { measureScore } from "./score/measure-score.js";
import { readGridFromScore } from "./score/read-chords.js";
import { showGridScreen } from "./screen/screen.js";
import {
  describeDiagonals,
  getBarStyle,
  getDirection,
  setBarStyle,
  setDiagonal,
  setDirection,
  settings,
  setWidening,
} from "./settings.js";
import { createGridBar } from "./grid-bar.js";

const CLEANING_DELAY_MS = 2500;

const isByHand = (grid) => getOrigin(grid) === BY_HAND;

// Grilles envoyées aux autres musiciens : `null` et `[]` quand il n'y en a pas.
const getPublicGrid = (tune) => listPublicGrids(tune)[0] || null;
const getOtherPublicGrids = (tune) => listPublicGrids(tune).slice(1);

provide({
  // Pour les autres écrans, par les ponts js/bridges/.
  grids: {
    areBarsDiagonal: () => settings.isDiagonal,
    alignChords,
    clearCursor,
    clipboard,
    createBarGrid,
    createChordLabel,
    createDiagonalBar,
    createGridMark,
    createOriginBadge,
    createPlaceMark,
    createRest,
    createSplitIcon,
    findTouchedPlace,
    fitGrids,
    isCounterclockwise,
    describeDiagonals,
    getBarStyle,
    getDirection,
    getDisplayedAbc,
    getOrigin,
    getUsualPosition,
    getWidening: () => settings.widening,
    isByHand,
    isFilled,
    linkGridToTune,
    listChordEvents,
    listGrids,
    listPublicGrids,
    measureScore,
    openActionSheet,
    addGrid,
    createGridBar,
    openGridEditor,
    openGridOutput,
    openGridViewer,
    openNewGrid,
    previewChord,
    readGridFromScore,
    setBarStyle,
    setDirection,
    setWidening,
    showCursor,
    splitBar,
    toggleDiagonal: () => setDiagonal(!settings.isDiagonal),
    writeScoreOnGrid,
  },

  showGridScreen,
  getGridKey,
  // Partage des grilles (js/services/, js/features/shared-documents/)
  listGrids,
  setGrids,
  getPublicGrid,
  getOtherPublicGrids,
  // Au démarrage (js/features/startup/)
  applyMeters: () => getTunes().forEach(applyMeter),
});

watchGrids();

/** Les grilles vides, laissées par d'anciennes versions, sont retirées au démarrage. */
setTimeout(() => {
  if (document.querySelector(".grid-editor")) return;
  const cleaned = getTunes().filter(removeEmptyGrids);
  if (!cleaned.length) return;
  saveData();
  if (getActiveTab() === "grid") showGridScreen();
}, CLEANING_DELAY_MS);
