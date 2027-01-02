/** Suites : liste, éditeur, plein écran, partage et export. */
import { provide } from "../../bridges/registry.js";
import { getSets, saveData } from "../../bridges/common.js";
import { markContextMigrationDone, needsContextMigration } from "../../bridges/sets.js";
import { takeOpening } from "./abc-text.js";
import { playOpenings } from "./playback.js";
import { changeSetTunes } from "./automatic-name.js";
import {
  countBars,
  getCategory,
  getCategoryLabel,
  guessCategory,
  joinTitles,
  shareContexts,
} from "./category.js";
import { isInView } from "./drafts.js";
import { editSet, startSet } from "./draft.js";
import { drawExportCard } from "./export-card.js";
import { renameFilteredContext } from "./filter-panel.js";
import { createGroupHeader, groupByCategory } from "./groups.js";
import { drawList, revealSet } from "./list.js";
import { hasWrittenChords, listScores, listTuneChords, muteChords } from "./playback.js";
import { setDrawings } from "./redraw.js";
import { drawSets } from "./screen.js";
import { quitSelection } from "./selection.js";
import { shareSet } from "./share.js";
import { openViewer } from "./viewer.js";
import { showSetsToLearn } from "./to-learn/screen.js";
import { showVisitedSet } from "./visited-set.js";

const MIGRATION_DELAY = 2000;

setDrawings({ list: drawList, screen: drawSets });

provide({
  showSetsScreen: drawSets,
  startSet,
  editSet,
  revealSet,
  drawSetList: drawList,
  isSetInView: isInView,
  quitSetSelection: quitSelection,
  renameFilteredContext,
  openSetViewer: openViewer,
  showVisitedSet,
  showSetsToLearn,
  groupSetsByCategory: groupByCategory,
  createSetGroupHeader: createGroupHeader,
  shareSet,
  drawExportCard,

  // Catégorie, nom et durée d'une suite.
  guessSetCategory: guessCategory,
  getSetCategory: getCategory,
  getSetCategoryLabel: getCategoryLabel,
  suggestSetName: joinTitles,
  changeSetTunes,
  countSetBars: countBars,
  addTuneContexts: shareContexts,

  // Partitions et accords à jouer.
  playOpenings,
  takeOpening,
  listSetScores: listScores,
  hasWrittenChords,
  muteChords,
  listTuneChords,
});

/** Avant la version 5, les répertoires d'une suite n'étaient pas recopiés dans ses morceaux. */
setTimeout(() => {
  if (!needsContextMigration()) return;
  getSets().forEach(shareContexts);
  markContextMigrationDone();
  saveData();
}, MIGRATION_DELAY);
