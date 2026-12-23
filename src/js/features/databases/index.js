/** Bases de morceaux : The Session, disques, fichiers ABC, recherche et ajout au catalogue. */
import { openDatabase } from "../../shared/database.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import { loadAlbums } from "./discs/albums.js";
import { showDiscScreen } from "./discs/screen.js";
import { forgetOrigin, openDiscs } from "./discs/state.js";
import { openTuneDiscs } from "./discs/tune-discs.js";
import { showNeighbours } from "./neighbours.js";
import { addRecord } from "./results/add-record.js";
import { createTuneList } from "./results/list.js";
import { searchRecords } from "./search/engine.js";
import {
  getSearchText,
  loadAllTunes,
  mountSearch,
  refreshSearch,
  setSearchText,
} from "./search/panel.js";
import { keepUpToDate } from "./the-session/auto-update.js";
import { describeDownloadError } from "./the-session/files.js";
import { getTunesUpdate, updateTunes } from "./the-session/update.js";
import { findSessionId, loadTunes } from "./tunes.js";
import { openSessionVersions } from "./versions/session-versions.js";
import { openDatabaseWindow } from "./window.js";

exposeToLegacy({
  // Pour les autres écrans, par les ponts js/shared/legacy-*.js.
  Databases: {
    addRecord,
    createTuneList,
    describeDownloadError,
    findSessionId,
    forgetOrigin,
    getSearchText,
    getTunesUpdate,
    loadAlbums,
    loadAllTunes,
    loadTunes,
    mountSearch,
    openDiscs,
    openSessionVersions,
    openTuneDiscs,
    refreshSearch,
    search: async (query, accepts) => searchRecords(await loadAllTunes(), query, { accepts }),
    setSearchText,
    showNeighbours,
    updateTunes,
  },
  // Onglet « disco », par js/shared/legacy-screens.js
  vDisco: showDiscScreen,
  // Menu, js/legacy/11-beta-admin.js
  openDb: openDatabaseWindow,
  // Sauvegardes automatiques, js/legacy/12-comptes-communaute.js
  dbOpen: openDatabase,
});

// Toute l'appli est chargée : lire les bases, puis les mettre à jour si besoin.
window.addEventListener("load", () => {
  loadTunes();
  keepUpToDate();
});
