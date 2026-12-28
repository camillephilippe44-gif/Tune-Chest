/** Contenu des setlists et chansons (js/features/songs/). */
import { app } from "./registry.js";

// Contenu d'une setlist
/** Lignes à afficher : `{ k, num, title, sub, tag, who, txt, musicians, capo }`. */
export const describeItems = (setlist) => app.describeSetlistItems(setlist);
/** Durée du set ou de la chanson, sans ce que dit la setlist. */
export const getUsualDuration = (item) => app.getUsualItemDuration(item);
/** Date, lieu et informations, sur une ligne. */
export const describeEvent = (setlist) => app.describeSetlistEvent(setlist);
export const toPlainText = (setlist) => app.writeSetlistAsText(setlist);
export function countItems(setlist) {
  const { s: sets, m: tunes, c: songs } = app.countSetlistItems(setlist);
  return { sets, tunes, songs };
}
export const getItemColor = (item) => app.getSetlistItemColor(item);
export const getItemSet = (item) => app.findSetlistItemSet(item);
export const getItemSong = (item) => app.findSetlistItemSong(item);
/** Setlist prête à envoyer, avec le texte des chansons. */
export const packSetlist = (setlist) => app.packSetlist(setlist);

// Suites
export const getSetUid = (set) => app.ensureUid(set);
export const getSetCategory = (set) => app.getSetCategory(set);
export const categoryLabel = (category) => app.getSetCategoryLabel(category);
export { getRhythmColor as rhythmColor } from "../shared/music/rhythms.js";

// Sets d'un groupe, pour l'aperçu
/** `{ name, tunes, sheet, note… }`, ou `null`. */
export const findBandSet = (id) => app.findBandSet(id);
export { createSheetChoice, createSheetPreview, openFreeSheet } from "./band.js";
export { getSetCapoShift } from "./sheet.js";
export { createCellGrid, fitGrids, isGridFilled } from "./songs.js";
export { getOpeningBars, openFullScore, renderPreview, togglePlayback } from "./tune.js";

// Chansons et mode Live
/** Chanson prête à montrer aux autres musiciens. */
export const packSong = (song) => app.packSong(song);
export const openSongPicker = (setlist, onClose) => app.openSongPicker(setlist, onClose);
export const editLyrics = (song, onChange) => app.openLyricsEditor(song, onChange);
/** `onChange` redessine l'écran après une modification. */
export const createSongCard = (song, onChange) => app.createSongCard(song, onChange);
export const createSongButtons = (song, onChange) => app.createSongButtons(song, onChange);
/** Paroles et grille d'une chanson de la setlist. */
export const createSongPreview = (item, onChange) => app.createSongPreview(item, onChange);
/** Ouvre le mode Live (concert). */
export const openLive = (setlist) => app.openLive(setlist);
export const rewindLive = () => app.rewindLive();
/** Demande dans quel groupe ranger une setlist personnelle. */
export const storeInBand = (setlist, onStored) => app.storeSetlistInBand(setlist, onStored);
