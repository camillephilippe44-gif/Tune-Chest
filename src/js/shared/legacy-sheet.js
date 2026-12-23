/** Pont vers l'ancien code : ce dont les grilles libres ont besoin. */
/* global Grids, sgBy, sgOg, zFrom, cpOf, createCapoControls, chUnSym, chDisp, gPal, keyRM */
import { findMeter } from "./music/rhythms.js";
import { formatTypedChord, readTypedText } from "./chord-timing.js";

export { formatTypedChord };

// Chansons
export const findSong = (id) => sgBy(id);
export const hasCellGrid = (song) => sgOg(song);
export const convertCellGrid = (grid) => zFrom(grid);
/** Demi-tons entre les accords entendus et les positions jouées avec le capo. */
export const getCapoShift = (song) => (song ? cpOf(song) : 0);
export const createSongCapo = (song, onChange) => createCapoControls(song, onChange);

// Dessin d'une mesure (js/features/grids/drawing/)
/** Réglage « Cases coupées en biais », comme dans les grilles irlandaises. */
export const areCellsSlanted = () => Grids.areBarsDiagonal();
/** Découpage d'une mesure, et place de chaque accord : `[gauche, bas, droite, haut]` de -1 à 1. */
export function describeSplit(bar) {
  const { shape, areas } = Grids.splitBar(bar.length ? bar : [""]);
  return { shape, areas };
}
export const createSlantedCell = (bar, semitones) =>
  Grids.createDiagonalBar(bar.length ? bar : [""], { capo: semitones });
/** Adapte la taille des accords à celle des cases. */
export const fitSlantedCells = (root) => Grids.fitGrids(root);

/** Petit dessin d'un découpage, pour les boutons. */
export const createSplitIcon = (shape) => Grids.createSplitIcon(shape);

// Accords
export const createRest = () => Grids.createRest();
/** Accord en texte simple, avec les symboles choisis dans les réglages (Δ, °…). */
export const formatChord = (chord) => chDisp(chord);
/** Lit des accords tapés, séparés par des espaces ou des virgules. */
export const readTypedChords = (text) =>
  readTypedText(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((chord) => chUnSym(chord));
/** Accords les plus courants d'une tonalité, comme « E dor ». */
export const listUsualChords = (key) => gPal(key);
export const isKnownKey = (key) => Boolean(keyRM(key));
export const playChord = (chord) => Grids.previewChord(chord);
/** Lit une écriture au stylet : `{ chords, isUnclear }`. */
export const readHandwriting = (text, usualChords) =>
  Grids.readHandwriting(text, usualChords, (chord) => chUnSym(chord));
/** Chiffrage d'un rythme : `jig` → `6/8`. */
export const getRhythmMeter = (rhythm) => findMeter(rhythm)?.join("/");

// Mesures copiées, communes avec l'éditeur de grille en mesures
export const getCopiedBars = () => Grids.clipboard.bars;
export function setCopiedBars(bars) {
  Grids.clipboard.bars = bars;
}
