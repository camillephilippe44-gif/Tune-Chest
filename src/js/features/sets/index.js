/** Suites : liste, éditeur, plein écran, partage et export. */
import { exposeToLegacy, getSets, saveData } from "../../shared/legacy.js";
import { markContextMigrationDone, needsContextMigration } from "../../shared/legacy-sets.js";
import { takeOpening } from "./abc-text.js";
import {
  countBars,
  getCategory,
  getCategoryLabel,
  guessCategory,
  joinTitles,
  shareContexts,
} from "./category.js";
import { editSet, startSet } from "./draft.js";
import { drawExportCard } from "./export-card.js";
import { renameFilteredContext } from "./filter-panel.js";
import { drawList, revealSet } from "./list.js";
import { hasWrittenChords, listScores, listTuneChords, muteChords } from "./playback.js";
import { setDrawings } from "./redraw.js";
import { drawSets } from "./screen.js";
import { quitSelection } from "./selection.js";
import { shareSet } from "./share.js";
import { openViewer } from "./viewer.js";

const MIGRATION_DELAY = 2000;

setDrawings({ list: drawList, screen: drawSets });

exposeToLegacy({
  vSets: drawSets,
  startSet,
  editSet,
  revealSet,
  quitSetSelection: quitSelection,
  renameFilteredContext,
  openSetViewer: openViewer,
  shareSet,
  rEx: drawExportCard,

  // Catégorie, nom et durée d'une suite.
  autoCat: guessCategory,
  setCat: getCategory,
  catLbl: getCategoryLabel,
  setName: joinTitles,
  barsOf: countBars,
  ctxSync: shareContexts,

  // Partitions et accords à jouer.
  first4: takeOpening,
  setAbcs: listScores,
  hasAcc: hasWrittenChords,
  pAbc: muteChords,
  gAccEvs: listTuneChords,
});

/** Avant la version 5, les répertoires d'une suite n'étaient pas recopiés dans ses morceaux. */
setTimeout(() => {
  if (!needsContextMigration()) return;
  getSets().forEach(shareContexts);
  markContextMigrationDone();
  saveData();
}, MIGRATION_DELAY);
