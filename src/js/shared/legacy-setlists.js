/** Pont vers l'ancien code : contenu des setlists et chansons (js/features/songs/). */
/* global setCat, catLbl, sgPack */

// Contenu d'une setlist
/** Lignes à afficher : `{ k, num, title, sub, tag, who, txt }`. */
export const describeItems = (setlist) => window.slLines(setlist);
/** Date, lieu et informations, sur une ligne. */
export const describeEvent = (setlist) => window.slInfo(setlist);
export const toPlainText = (setlist) => window.slText(setlist);
export function countItems(setlist) {
  const { s: sets, m: tunes, c: songs } = window.slCnt(setlist);
  return { sets, tunes, songs };
}
export const getItemColor = (item) => window.slCol(item);
export const getItemSet = (item) => window.slSet(item);
export const getItemSong = (item) => window.slSong(item);
/** Setlist prête à envoyer, avec le texte des chansons. */
export const packSetlist = (setlist) => window.slPack(setlist);

// Suites
export const getSetUid = (set) => window.slUid(set);
export const getSetCategory = (set) => setCat(set);
export const categoryLabel = (category) => catLbl(category);
export { getRhythmColor as rhythmColor } from "./music/rhythms.js";

// Chansons et mode Live
/** Chanson prête à montrer aux autres musiciens. */
export const packSong = (song) => sgPack(song);
export const openSongPicker = (setlist, onClose) => window.slSongPick(setlist, onClose);
export const editLyrics = (song, onChange) => window.lvEdit(song, onChange);
/** `onChange` redessine l'écran après une modification. */
export const createSongCard = (song, onChange) => window.createSongCard(song, onChange);
export const createSongButtons = (song, onChange) => window.createSongButtons(song, onChange);
/** Ouvre le mode Live (concert). */
export const openLive = (setlist) => window.lvOpen(setlist);
export const rewindLive = () => window.rewindLive();
