/** Chansons : paroles et accords, contenu des setlists, impression et mode Live. */
import { exposeToLegacy, getSetlists, getSongs } from "../../shared/legacy.js";
import { preferSpelling } from "../../shared/legacy-chords.js";
import { createCapoControls } from "./chord-controls.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { addSong, copyDetails, findSong, importSong, packSong, visitSong } from "./library.js";
import { openLive, rewindLive } from "./live/live.js";
import { showSongs } from "./screen.js";
import {
  countItems,
  describeEvent,
  describeItems,
  ensureUid,
  findItemSet,
  findItemSong,
  getItemColor,
  packSetlist,
  writeAsText,
} from "./setlist-items.js";
import { createSongButtons, createSongCard } from "./song-card.js";
import { convertCellGrid, hasCellGrid } from "./song-grid.js";
import { openSongInfo } from "./song-info.js";
import { openSongPicker } from "./song-picker.js";
import { getShift } from "./transposition.js";
import { openSongView } from "./view/song-view.js";

exposeToLegacy({
  // Onglet (js/legacy/07-catalogue.js)
  vSongs: showSongs,

  // Chansons : Groupe, communauté, sauvegardes, synchro
  SGS: getSongs,
  sgBy: findSong,
  sgView: openSongView,
  sgInfo: openSongInfo,
  sgPack: packSong,
  sgImp: importSong,
  sgTmp: visitSong,
  slSongAdd: addSong,
  lyP: copyDetails,
  createSongCard,

  // Grille d'une chanson (js/features/band/free-grid.js)
  createCapoControls,
  cpOf: getSheetCapo,
  sgOg: hasCellGrid,
  zFrom: convertCellGrid,

  // Contenu des setlists (js/shared/legacy-setlists.js)
  SLS: getSetlists,
  slLines: describeItems,
  slCnt: countItems,
  slInfo: describeEvent,
  slText: writeAsText,
  slCol: getItemColor,
  slSet: findItemSet,
  slSong: findItemSong,
  slPack: packSetlist,
  slUid: ensureUid,
  slSongPick: openSongPicker,
  lvEdit: openLyricsEditor,
  createSongButtons,
  lvOpen: openLive,
  rewindLive,
});

/** Demi-tons entre les accords entendus et ceux écrits sur la feuille. */
function getSheetCapo(song) {
  if (!song) return 0;
  const { semitones, spelling } = getShift(song);
  if (spelling) preferSpelling(spelling);
  return semitones;
}
