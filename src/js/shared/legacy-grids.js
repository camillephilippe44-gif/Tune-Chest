/** Pont vers l'ancien code : ce dont les grilles d'accords ont besoin (partition, lecture, éditeur). */
/* global gPubG, gPubA, TON, MODES, tzHas, openFix,
   OtherVersions, Dialogs, kbHelp, DeviceSync, useTick, vSongs, catalogFilters,
   dgFavL, dgFavEff, dgFavRemove, dgFavAttach, dgStrip, dgPick, dgWasLong, dgSave,
   chPrevA, Grids */
/* global DGKEY:writable, DGFO:writable, DGFE:writable, DGFK:writable */
import { openTuneCard } from "./legacy-catalog.js";
import { findMeter } from "./music/rhythms.js";
import { removeWrittenChords } from "./music/written-chords.js";
import {
  getActiveTab,
  getTunes,
  isAdministrator,
  redrawTuneList,
  saveData,
  toElement,
} from "./legacy.js";
import { ENDLESS } from "./playback/events.js";
import { followPlayback, play } from "./playback/player.js";
import { isLooping } from "./playback/settings.js";
export { countPartsAndBars as countScore } from "../core/tunes/measure-tune.js";
export { createCountInButton, createMelodyButton } from "./playback/buttons.js";
export { getTempo as getPlaybackTempo, isLooping, setLooping } from "./playback/settings.js";
import { redrawSongScreens } from "./legacy-songs.js";

/** Compte l'usage de l'appli (statistiques anonymes de js/features/admin/). */
export const countUse = (name) => useTick(name);

// Partition
export {
  createBlankAbc as createBlankScore,
  listMeteredRhythms as listScoreRhythms,
} from "./music/rhythms.js";
/** `[nombre de temps, unité]` d'un rythme : `jig` → `[6, 8]`. */
export const getMeter = (rhythm) => findMeter(rhythm) || findMeter("reel");
/** Éditeur de partition, pour un texte qui n'est pas encore dans le catalogue. */
export const editScoreText = ({ title, abc, draftKey, onSave }) =>
  openFix(null, { title, abc, dk: draftKey, onSave });

// Tonalité
export const listTonics = () => TON;
export const listModes = () => MODES;
/** Tonalité dans laquelle les favoris des diagrammes sont proposés, ou `null`. */
export function setDiagramKey(key) {
  DGKEY = key && { pc: key.note, sh: key.shift };
}
/** Couleurs à l'essai, visibles de l'administrateur seulement. */
export function canTryNewColors() {
  try {
    return isAdministrator();
  } catch {
    return false;
  }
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
  toElement(dgStrip(grid, showChord, true, keyChords, usualChords));
/** Diagrammes des accords d'une grille ; `showChord` : l'accord tel que la grille l'affiche. */
export const createViewerStrip = (grid, showChord) => toElement(dgStrip(grid, showChord, false));
/** Fait entendre la position choisie dans cette grille pour un accord. */
export function playChordPosition(grid, chord) {
  const frets = dgPick(grid, chord);
  if (frets) chPrevA(frets);
}
export const playPosition = (frets) => chPrevA(frets);
export const wasDiagramPressed = (button) => dgWasLong(button);
/** Accord favori adapté à la tonalité : `{ chord, position }`. */
export function getFavorite(index) {
  const favorite = dgFavL()[index];
  if (!favorite) return null;
  const { n: chord, f: position } = dgFavEff(favorite);
  return { chord, position };
}
export const removeFavorite = (index) => dgFavRemove(index);
export const attachFavorites = () => dgFavAttach();
export function toggleFavorites() {
  DGFO = !DGFO;
  DGFE = false;
}
export const isRemovingFavorites = () => DGFE;
export function toggleFavoriteRemoval() {
  DGFE = !DGFE;
}
export function setFavoritesFollowKey(follows) {
  DGFK = follows;
  dgSave();
}

// Autres écrans
export { getRhythmColor } from "./music/rhythms.js";
export const hasFreeSheet = (tune) => tzHas(tune);
export const openFreeSheet = (id, { isEditing, onClose }) =>
  window.openFreeSheet(String(id), { isEditing, onClose });
export const openGridsOfOthers = (id, onAdded) => OtherVersions.openGrids(id, onAdded);
export const showKeyboardHelp = () => kbHelp();
/** Bandeau « Annuler », affiché quelques secondes. */
export function offerUndo(text, onUndo, duration) {
  Dialogs.showUndoBar({ detail: text, onUndo, duration });
}
/** Redessine l'écran qui était sous une grille. */
export function redrawCurrentScreen() {
  const tab = getActiveTab();
  if (tab === "grid") window.vGrid();
  else if (tab === "songs") vSongs();
  else if (tab === "cat" || tab === "learn") redrawTuneList();
  else redrawSongScreens(tab);
}
/** Montre un morceau dans son onglet, sans filtre qui le cacherait. */
export function revealTune(tune) {
  catalogFilters.q = "";
  if (!getTunes().some((other) => other.draft)) catalogFilters.dr = "";
  openTuneCard(tune);
}
/** Enregistre, puis synchronise. Rend `true` ou `false` ; `null` sans compte. */
export async function saveAndSync() {
  saveData();
  try {
    return DeviceSync.isOn() ? (await DeviceSync.syncNow()) === true : null;
  } catch {
    return false;
  }
}
/** Grilles que l'on accepte de montrer : ni automatiques, ni privées. */
export const listPublicGrids = (tune) => Grids.listPublicGrids(tune);

/** Grille à montrer aux autres musiciens. */
export const getPublicGrid = (tune) => gPubG(tune);
export const getOtherPublicGrids = (tune) => gPubA(tune);
