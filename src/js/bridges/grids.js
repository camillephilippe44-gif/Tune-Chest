/** Ce dont les grilles d'accords ont besoin (partition, lecture, éditeur). */
import { app } from "./registry.js";
import { openTuneCard } from "./catalog.js";
import { findMeter } from "../shared/music/rhythms.js";
import { removeWrittenChords } from "../shared/music/written-chords.js";
import { getActiveTab, getTunes, redrawTuneList, saveData, toElement } from "./common.js";
import { ENDLESS } from "../shared/playback/events.js";
import { followPlayback, play } from "../shared/playback/player.js";
import { removeEmptyFreeGrids } from "../shared/free-grids.js";
import { isLooping } from "../shared/playback/settings.js";
export { countPartsAndBars as countScore } from "../core/tunes/measure-tune.js";
export { createCountInButton, createMelodyButton } from "../shared/playback/buttons.js";
export { isLooping, setLooping } from "../shared/playback/settings.js";
import { redrawSongScreens } from "./songs.js";

/** Compte l'usage de l'appli (statistiques anonymes de js/features/admin/). */
export const countUse = (name) => app.countUse(name);

// Partition
export {
  createBlankAbc as createBlankScore,
  listMeteredRhythms as listScoreRhythms,
} from "../shared/music/rhythms.js";
/** `[nombre de temps, unité]` d'un rythme : `jig` → `[6, 8]`. */
export const getMeter = (rhythm) => findMeter(rhythm) || findMeter("reel");
/** Éditeur de partition, pour un texte qui n'est pas encore dans le catalogue. */
export const editScoreText = ({ title, abc, draftKey, onSave }) =>
  app.openScoreEditor(null, { title, abc, dk: draftKey, onSave });

// Tonalité
export const listTonics = () => app.KEY_NOTES;
export const listModes = () => app.MODES;
/** Tonalité dans laquelle les favoris des diagrammes sont proposés, ou `null`. */
export function setDiagramKey(key) {
  app.diagramKey = key && { pc: key.note, sh: key.shift };
}

// Lecture
/** `events` : accords à jouer (playback/chord-events.js) ; `start` : moment de départ, en rondes. */
export const playWithChords = (abc, events, start = 0) =>
  play({
    scores: [removeWrittenChords(abc)],
    start,
    chords: events,
    repeats: isLooping() ? ENDLESS : 1,
  });
/** `follow` reçoit le temps écoulé, en rondes ; un nombre négatif à l'arrêt. */
export const followTime = (follow) => followPlayback(follow);

// Diagrammes
/** `keyChords` : accords de la tonalité ; `usualChords` : accords habituels de la personne. */
export const createEditorStrip = (grid, { showChord, keyChords, usualChords }) =>
  toElement(app.createDiagramStrip(grid, showChord, true, keyChords, usualChords));
/** Diagrammes des accords d'une grille ; `showChord` : l'accord tel que la grille l'affiche. */
export const createViewerStrip = (grid, showChord) =>
  toElement(app.createDiagramStrip(grid, showChord, false));
/** Fait entendre la position choisie dans cette grille pour un accord. */
export function playChordPosition(grid, chord) {
  const frets = app.pickDiagram(grid, chord);
  if (frets) app.playPosition(frets);
}
export const playPosition = (frets) => app.playPosition(frets);
export const wasDiagramPressed = (button) => app.wasDiagramLongPressed(button);
/** Accord favori adapté à la tonalité : `{ chord, position }`. */
export function getFavorite(index) {
  const favorite = app.listFavoriteDiagrams()[index];
  if (!favorite) return null;
  const { n: chord, f: position } = app.adaptFavoriteDiagram(favorite);
  return { chord, position };
}
export const removeFavorite = (index) => app.removeFavoriteDiagram(index);
export const attachFavorites = () => app.attachOldFavoriteDiagrams();
export function toggleFavorites() {
  app.showsFavoriteDiagrams = !app.showsFavoriteDiagrams;
  app.removesFavoriteDiagrams = false;
}
export const isRemovingFavorites = () => app.removesFavoriteDiagrams;
export function toggleFavoriteRemoval() {
  app.removesFavoriteDiagrams = !app.removesFavoriteDiagrams;
}
export function setFavoritesFollowKey(follows) {
  app.favoritesFollowKey = follows;
  app.saveDiagramSettings();
}

// Autres écrans
export { getRhythmColor } from "../shared/music/rhythms.js";
export const hasFreeSheet = (tune) => app.hasFreeSheet(tune);
export const chooseGridKind = (tune, options) => app.chooseGridKind(tune, options);
/** Une des grilles d'un morceau : `{ isFree, index }`. */
export function openGrid(tune, { isFree, index }, onClose = redrawCurrentScreen) {
  const id = String(tune.id);
  if (isFree) {
    removeEmptyFreeGrids(tune);
    app.openFreeSheet(id, { version: index, onClose });
  } else app.grids.openGridViewer(id, { version: index });
}
export const openFreeSheet = (id, options) => app.openFreeSheet(String(id), options);
export const openGridsOfOthers = (id, onAdded) => app.otherVersions.openGrids(id, onAdded);
export const showKeyboardHelp = () => app.toggleKeyboardHelp();
/** Bandeau « Annuler », affiché quelques secondes. */
export function offerUndo(text, onUndo, duration) {
  app.dialogs.showUndoBar({ detail: text, onUndo, duration });
}
/** Mes morceaux, À apprendre, ou le répertoire Céilí, qui reprend la même liste. */
const isTuneListShown = (tab) =>
  ["cat", "learn", "kelly"].includes(tab) && Boolean(document.getElementById("list"));
/** Redessine l'écran qui était sous une grille. */
export function redrawCurrentScreen() {
  const tab = getActiveTab();
  if (tab === "grid") app.showGridScreen();
  else if (tab === "songs" || tab === "learnsongs") app.showSongsScreen();
  else if (isTuneListShown(tab)) redrawTuneList();
  else redrawSongScreens(tab);
}
/** Montre un morceau dans son onglet, sans filtre qui le cacherait. */
export function revealTune(tune) {
  app.catalogFilters.q = "";
  if (!getTunes().some((other) => other.draft)) app.catalogFilters.dr = "";
  openTuneCard(tune);
}
/** Enregistre, puis synchronise. Rend `true` ou `false` ; `null` sans compte. */
export async function saveAndSync() {
  saveData();
  try {
    return app.deviceSync.isOn() ? (await app.deviceSync.syncNow()) === true : null;
  } catch {
    return false;
  }
}
/** Grilles que l'on accepte de montrer : ni automatiques, ni privées. */
export const listPublicGrids = (tune) => app.grids.listPublicGrids(tune);

/** Grille à montrer aux autres musiciens. */
export const getPublicGrid = (tune) => app.getPublicGrid(tune);
export const getOtherPublicGrids = (tune) => app.getOtherPublicGrids(tune);

// Menu « 📤 Exporter » d'un morceau (js/features/share/)
/** Grilles remplies, ma préférée en premier. */
export const listGrids = (tune) => app.grids.listGrids(tune).filter(app.grids.isFilled);
/** Mise en page d'une grille, pour l'imprimer ou en faire un PDF. */
export const openGridOutput = (tune, grid) => app.grids.openGridOutput(tune, grid);
