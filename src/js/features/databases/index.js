/** Bases de morceaux : The Session, disques, fichiers ABC, recherche et ajout au catalogue. */
import { provide } from "../../bridges/registry.js";
import { openDatabase } from "../../shared/database.js";
import { loadAlbums } from "./discs/albums.js";
import * as discFinder from "./discs/disc-finder.js";
import { showDiscScreen } from "./discs/screen.js";
import { forgetOrigin, openDiscs } from "./discs/state.js";
import { createTuneDiscs, createTuneDiscsButton } from "./discs/tune-discs.js";
import { scheduleLengthCheck } from "./length-check/length-check.js";
import { showNeighbours } from "./neighbours.js";
import { addRecord, readRecord } from "./results/add-record.js";
import { createTuneList } from "./results/list.js";
import { searchRecords } from "./search/engine.js";
import {
  getSearchText,
  loadAllTunes,
  mountSearch,
  refreshSearch,
  setSearchText,
} from "./search/panel.js";
import { createDownload } from "./search/download.js";
import { mountTuneChoice } from "./search/tune-choice.js";
import { keepUpToDate } from "./the-session/auto-update.js";
import { describeDownloadError, downloadJson } from "./the-session/files.js";
import { getTunesUpdate, updateTunes } from "./the-session/update.js";
import { findSessionId, loadSessionId, loadSessionVersions, loadTunes } from "./tunes.js";
import { openSessionVersions } from "./versions/session-versions.js";
import { putUsualFirst } from "./versions/usual-version.js";
import { openDatabaseWindow } from "./window.js";

provide({
  // Pour les autres écrans, par les ponts js/bridges/.
  databases: {
    addRecord,
    createDownload,
    createTuneDiscs,
    createTuneDiscsButton,
    createTuneList,
    describeDownloadError,
    discFinder,
    downloadJson,
    findSessionId,
    loadSessionId,
    loadSessionVersions,
    forgetOrigin,
    getSearchText,
    getTunesUpdate,
    loadAlbums,
    loadAllTunes,
    loadTunes,
    mountSearch,
    mountTuneChoice,
    openDiscs,
    openSessionVersions,
    putUsualFirst,
    readRecord,
    openWindow: openDatabaseWindow,
    refreshSearch,
    search: async (query, options) =>
      searchRecords(await loadAllTunes(), query, { prepare: putUsualFirst, ...options }),
    setSearchText,
    showNeighbours,
    updateTunes,
  },
  // Onglet « disco », par js/bridges/screens.js
  showDiscScreen,
  // Sauvegardes automatiques, js/features/backup/
});

// Toute l'appli est chargée : lire les bases, puis les mettre à jour si besoin.
window.addEventListener("load", () => {
  loadTunes();
  keepUpToDate();
  scheduleLengthCheck();
});
