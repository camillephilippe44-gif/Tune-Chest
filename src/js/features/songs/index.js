/** Chansons : paroles et accords, contenu des setlists, impression et mode Live. */
import { provide } from "../../bridges/registry.js";
import { getSetlists, getSongs } from "../../bridges/common.js";
import { canUseCapo } from "./capo-use.js";
import { createCapoControls } from "./chord-controls.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { addSong, copyDetails, findSong, importSong, packSong, visitSong } from "./library.js";
import { showNewSong } from "./find/new-song.js";
import { openLive, rewindLive } from "./live/live.js";
import { showSongs } from "./screen.js";
import {
  countItems,
  describeEvent,
  describeItems,
  ensureUid,
  findItemSet,
  findItemSong,
  getUsualDuration,
  getItemColor,
  packSetlist,
  writeAsText,
} from "./setlist-items.js";
import { createSongButtons, createSongCard } from "./song-card.js";
import { convertCellGrid, hasCellGrid } from "./song-grid.js";
import { saveSongScore } from "./score/song-score.js";
import { songParts } from "./song-parts.js";
import { songSettings } from "./song-settings.js";
import { openSongInfo } from "./song-info.js";
import { openSongPicker } from "./song-picker.js";
import { createSongContent } from "./live/live-pages.js";
import { getSetShift, getShift } from "./transposition.js";
import { openSongView } from "./view/song-view.js";

provide({
  // Onglet (js/bridges/screens.js)
  showSongsScreen: showSongs,
  showNewSongScreen: showNewSong,

  // Chansons : Groupe, communauté, sauvegardes, synchro
  findSong,
  openSongView,
  openSongInfo,
  packSong,
  importSong,
  visitSong,
  addSong,
  copySongDetails: copyDetails,
  createSongCard,
  songSettings,
  songParts,
  saveSongScore,

  // Grille d'une chanson (js/features/free-sheet/)
  createCapoControls,
  canUseSongCapo: canUseCapo,
  getSongShift: getShift,
  getSetShift,
  hasCellGrid,
  convertCellGrid,

  // Contenu des setlists (js/bridges/setlists.js)
  describeSetlistItems: describeItems,
  getUsualItemDuration: getUsualDuration,
  countSetlistItems: countItems,
  describeSetlistEvent: describeEvent,
  writeSetlistAsText: writeAsText,
  getSetlistItemColor: getItemColor,
  findSetlistItemSet: findItemSet,
  findSetlistItemSong: findItemSong,
  packSetlist,
  ensureUid,
  openSongPicker,
  openLyricsEditor,
  createSongButtons,
  openLive,
  createSongPreview: createSongContent,
  rewindLive,
});
