/** Contenu des setlists et chansons (js/features/songs/). */
import { app } from "./registry.js";
import { assignPresenterColors } from "../shared/transition/presenters.js";

// Contenu d'une setlist
/** Lignes à afficher : `{ k, num, title, sub, tag, who, txt, musicians, titleParts, songKey… }`. */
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

// Qui présente
const holdsSetlist = (setlist) => (other) => other === setlist || other.props?.includes(setlist);
const findSetlistBand = (setlist) =>
  app.listBands().find(({ sls = [] }) => sls.some(holdsSetlist(setlist)));
/** Musiciens du groupe à qui est la setlist, ou la proposition. */
export function listSetlistMusicians(setlist) {
  const band = findSetlistBand(setlist);
  return band ? app.listBandMusicians(band) : [];
}
export { getMusicianFirstName } from "./band-names.js";
/** Demande les prénoms du groupe ; rend vrai s'il y a du nouveau. */
export async function loadMusicianFirstNames(setlist) {
  const band = findSetlistBand(setlist);
  return band ? app.loadBandFirstNames(band) : false;
}
/** Faux dans un groupe où aucun de mes instruments ne se joue avec un capo. */
export function canUseCapoInSetlist(setlist) {
  const band = findSetlistBand(setlist);
  return !band || app.canUseCapoInBand(band);
}
/** Couleur de chacun dans cette setlist : une fonction qui la donne pour un nom. */
export const getPresenterColors = (setlist) =>
  assignPresenterColors(listSetlistMusicians(setlist), setlist.items);

// Suites
export const getSetUid = (set) => app.ensureUid(set);
export const getSetCategory = (set) => app.getSetCategory(set);
export const categoryLabel = (category) => app.getSetCategoryLabel(category);
export { getRhythmColor as rhythmColor } from "../shared/music/rhythms.js";

// Sets d'un groupe, pour l'aperçu
/** `{ name, tunes, sheet, note… }`, ou `null`. */
export const findBandSet = (id) => app.findBandSet(id);
export { createSetSheet, createSheetChoice, createSheetPreview, openFreeSheet } from "./band.js";
export { getSetCapoShift } from "./sheet.js";
export { createCellGrid, fitGrids, isGridFilled } from "./songs.js";
export { getOpeningBars, openFullScore, renderPreview, togglePlayback } from "./tune.js";

// Chansons et mode Live
/** Chanson prête à montrer aux autres musiciens. */
export const packSong = (song) => app.packSong(song);
export const openSongPicker = (setlist, onClose) => app.openSongPicker(setlist, onClose);
export const editLyrics = (song, onChange) => app.openLyricsEditor(song, onChange);
/** `onChange` redessine l'écran après une modification. */
export const createSongCard = (song, onChange, options) =>
  app.createSongCard(song, onChange, options);
export const createSongButtons = (song, onChange) => app.createSongButtons(song, onChange);
/** Paroles et grille d'une chanson de la setlist. */
export const createSongPreview = (item, onChange) => app.createSongPreview(item, onChange);
/** Prépare le Live. */
export const openLive = (setlist) => app.openLive(setlist);
/** Déjà prêt : la scène tout de suite, depuis le début. */
export const startLive = (setlist) => app.openLive(setlist, { isReady: true });
/** La scène du Live pour un programme de céilí : js/features/songs/live/program-pages.js. */
export const openLiveProgram = (lines, options) => app.openLiveProgram(lines, options);
/** Demande dans quel groupe ranger une setlist personnelle. */
export const storeInBand = (setlist, onStored) => app.storeSetlistInBand(setlist, onStored);
