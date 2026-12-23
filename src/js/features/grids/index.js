/**
 * Grilles d'accords en mesures : onglet « Grilles », éditeur, plein écran, et dessin d'une grille
 * partout ailleurs (suites, chansons, grilles libres, catalogues des autres musiciens).
 */
import {
  exposeStateToLegacy,
  exposeToLegacy,
  getActiveTab,
  getTunes,
  saveData,
} from "../../shared/legacy.js";
import { clipboard } from "./editor/clipboard.js";
import { openActionSheet } from "./action-sheet.js";
import { linkGridToTune, writeScoreOnGrid } from "./create/complete-draft.js";
import { openNewGrid } from "./create/new-grid.js";
import { fitGrids, watchGrids } from "./drawing/auto-fit.js";
import { createBarGrid } from "./drawing/bar-grid.js";
import { createChordLabel, createRest } from "./drawing/chord-label.js";
import { createDiagonalBar, createSplitIcon, splitBar } from "./drawing/diagonal-bar.js";
import { createGridMark, createOriginBadge } from "./drawing/origin-badge.js";
import { openGridEditor } from "./editor/window.js";
import { openGridViewer } from "./full-screen/viewer.js";
import { readHandwriting } from "./model/handwriting.js";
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
import { listChordEvents } from "./playback/chord-events.js";
import { clearCursor, showCursor } from "./playback/cursor.js";
import { previewChord } from "./playback/preview.js";
import { alignChords } from "./score/align-chords.js";
import { getDisplayedAbc } from "./score/displayed-abc.js";
import { measureScore } from "./score/measure-score.js";
import { readGridFromScore } from "./score/read-chords.js";
import { showGridScreen } from "./screen/screen.js";
import { setDiagonal, settings } from "./settings.js";

const CLEANING_DELAY_MS = 2500;

const isByHand = (grid) => getOrigin(grid) === BY_HAND;

// Grilles envoyées aux autres musiciens : `null` et `[]` quand il n'y en a pas.
const getPublicGrid = (tune) => listPublicGrids(tune)[0] || null;
const getOtherPublicGrids = (tune) => listPublicGrids(tune).slice(1);

exposeToLegacy({
  // Pour les autres écrans, par les ponts js/shared/legacy-*.js.
  Grids: {
    areBarsDiagonal: () => settings.isDiagonal,
    alignChords,
    clearCursor,
    clipboard,
    createBarGrid,
    createChordLabel,
    createDiagonalBar,
    createGridMark,
    createOriginBadge,
    createRest,
    createSplitIcon,
    fitGrids,
    getDisplayedAbc,
    getUsualPosition,
    isByHand,
    isFilled,
    linkGridToTune,
    listChordEvents,
    listGrids,
    listPublicGrids,
    measureScore,
    openActionSheet,
    openGridEditor,
    openGridViewer,
    openNewGrid,
    previewChord,
    readGridFromScore,
    readHandwriting,
    showCursor,
    splitBar,
    writeScoreOnGrid,
  },

  // Catalogue et réglages (js/legacy/11-beta-admin.js)
  vGrid: showGridScreen,
  openGrid: openGridEditor,
  galtSet: setDiagonal,
  // Versions des autres musiciens (js/legacy/12-comptes-communaute.js)
  openGridView: (subject, startsNow, version) => openGridViewer(subject, { startsNow, version }),
  gridHtml: (grid, _selection, _isEditable, textSize) =>
    createBarGrid(grid, { textSize }).outerHTML,
  gBadge: (grid) => createOriginBadge(grid).outerHTML,
  gSt: getOrigin,
  gK: getGridKey,
  // Partage des grilles (js/services/, js/legacy/12-comptes-communaute.js)
  gAll: listGrids,
  gPut: setGrids,
  gFull: isFilled,
  gPubG: getPublicGrid,
  gPubA: getOtherPublicGrids,
  // Au démarrage (js/features/startup/)
  gTsAll: () => getTunes().forEach(applyMeter),
});

exposeStateToLegacy({
  GALT: { get: () => settings.isDiagonal },
  GDIR: {
    get: () => settings.direction,
    set: (direction) => {
      settings.direction = direction;
    },
  },
  GWID: {
    get: () => settings.widening,
    set: (widening) => {
      settings.widening = widening;
    },
  },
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
