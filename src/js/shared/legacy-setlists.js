/** Pont vers l'ancien code : contenu des setlists et chansons (js/features/songs/). */
/* global LVC:writable */
/* global slLines, slCnt, slInfo, slText, slCol, slSet, slSong, slSongPick, slPack, slUid, lvOpen,
   lvEdit, sgCard, sgWire, sgBts, ctxList, setCat, catLbl, rhC */
import { toElement } from "./legacy.js";

// Contenu d'une setlist
/** Lignes à afficher : `{ k, num, title, sub, tag, who, txt }`. */
export const describeItems = (setlist) => slLines(setlist);
/** Date, lieu et informations, sur une ligne. */
export const describeEvent = (setlist) => slInfo(setlist);
export const toPlainText = (setlist) => slText(setlist);
export function countItems(setlist) {
  const { s: sets, m: tunes, c: songs } = slCnt(setlist);
  return { sets, tunes, songs };
}
export const getItemColor = (item) => slCol(item);
export const getItemSet = (item) => slSet(item);
export const getItemSong = (item) => slSong(item);
/** Setlist prête à envoyer, avec le texte des chansons. */
export const packSetlist = (setlist) => slPack(setlist);

// Suites et répertoires
export const listContexts = () => ctxList();
export const getSetUid = (set) => slUid(set);
export const getSetCategory = (set) => setCat(set);
export const categoryLabel = (category) => catLbl(category);
export const rhythmColor = (rhythm) => rhC(rhythm);

// Chansons et mode Live
export const openSongPicker = (setlist, onClose) => slSongPick(setlist, onClose);
export const editLyrics = (song, onChange) => lvEdit(song, onChange);
export const createSongCard = (song) => toElement(sgCard(song));
export const createSongButtons = (song) => toElement(sgBts(song));
/** Branche les boutons de chansons dessinés dans `container`. */
export const wireSongButtons = (container, findSong, onChange) =>
  sgWire(container, findSong, onChange);
/** Ouvre le mode Live (concert). */
export const openLive = (setlist) => lvOpen(setlist);
export function rewindLive() {
  LVC = 0;
}
