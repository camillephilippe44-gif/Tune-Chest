/** « Réviser » (js/features/practice/) : un set, une chanson ou une setlist, en plein écran. */
import { app } from "./registry.js";

// Ce que les autres écrans lui demandent ; `onClose` est appelé au retour.
export const practiseSetlist = (setlist, options) => app.practice.openSetlist(setlist, options);
/** `items` : `[{ k: "z", z: set }, { k: "c", sid: chanson, title }]`, comme dans une setlist. */
export const practiseTitles = (name, items, options) =>
  app.practice.openTitles(name, items, options);
/** Dernière révision : `{ name, title, resume(options) }`, ou `null`. */
export const findLastPractice = () => app.practice.findLatest();

// Ce que lui-même demande aux autres
export { createSetSheet, createSheetChoice, createSheetPreview, getSongSettings } from "./band.js";
export { closeBottomPlayer, findKnownAttachment, openRecording } from "./recorder.js";
export {
  createCellGrid,
  describeItems,
  findBandSet,
  fitGrids,
  getItemColor,
  getItemSet,
  getItemSong,
  getSetCapoShift,
  isGridFilled,
} from "./setlists.js";
export { arrangeBars, openActionSheet, openLink } from "./songs.js";
export { openTraining, renderPlayableScore, togglePlayback } from "./tune.js";
export { play } from "../shared/playback/player.js";
/** Paroles, grille et boutons d'une chanson, chacun à part (js/features/songs/song-parts.js). */
export const getSongParts = () => app.songParts;
/** Ma partition libre d'un titre : l'ouvrir pour l'écrire, et la dessiner une fois à l'écran. */
/** Ma partition ou ma grille libre ; `part` : `FREE_SCORE` ou `FREE_GRID`. */
export const openMySheet = (key, part, options) => app.openMySheet(key, part, options);
export const drawSheetScores = (root) => app.drawSheetScores(root);
/** Accordeur dans une petite fenêtre, sans quitter le titre. */
export const openTuner = () => app.openTunerWindow();
/** Met en pause l'enregistrement du lecteur du bas, sans le fermer. */
export const pauseRecordings = () => app.pauseLinkPlayer();
