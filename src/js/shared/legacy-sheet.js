/** Pont vers l'ancien code : ce dont les grilles libres ont besoin. */
/* global Grids, sgBy, sgOg, zFrom, getSongShift, createCapoControls */
import { readSymbols } from "./music/chord-names.js";
import { listKeyChords } from "./music/key-chords.js";
import { parseKey } from "./music/keys.js";
import { findMeter } from "./music/rhythms.js";
import { formatTypedChord, readTypedText } from "./chord-timing.js";

export { formatTypedChord };

// Chansons
export const findSong = (id) => sgBy(id);
export const hasCellGrid = (song) => sgOg(song);
export const convertCellGrid = (grid) => zFrom(grid);
/** Écart entre les accords entendus et les positions jouées avec le capo : `{ semitones, spelling }`. */
export const getCapoShift = (song) => (song ? getSongShift(song) : { semitones: 0 });
export const createSongCapo = (song, onChange) => createCapoControls(song, onChange);

// Dessin d'une mesure (js/features/grids/drawing/)
/** Réglage « Cases coupées en biais », comme dans les grilles irlandaises. */
export const areCellsSlanted = () => Grids.areBarsDiagonal();
/** Découpage d'une mesure, et place de chaque accord : `[gauche, bas, droite, haut]` de -1 à 1. */
export function describeSplit(bar) {
  const { shape, areas } = Grids.splitBar(bar.length ? bar : [""]);
  return { shape, areas };
}
export const createSlantedCell = (bar, { semitones, spelling }) =>
  Grids.createDiagonalBar(bar.length ? bar : [""], { capo: semitones, spelling });
/** Adapte la taille des accords à celle des cases. */
export const fitSlantedCells = (root) => Grids.fitGrids(root);

/** Petit dessin d'un découpage, pour les boutons. */
export const createSplitIcon = (shape) => Grids.createSplitIcon(shape);

// Accords
export const createRest = () => Grids.createRest();
/** Lit des accords tapés, séparés par des espaces ou des virgules. */
export const readTypedChords = (text) =>
  readTypedText(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(readSymbols);
/** Accords les plus courants d'une tonalité, comme « E dor ». */
export const listUsualChords = (key) => listKeyChords(key);
export const isKnownKey = (key) => Boolean(parseKey(key));
export const playChord = (chord) => Grids.previewChord(chord);
/** Lit une écriture au stylet : `{ chords, isUnclear }`. */
export const readHandwriting = (text, usualChords) =>
  Grids.readHandwriting(text, usualChords, readSymbols);
/** Chiffrage d'un rythme : `jig` → `6/8`. */
export const getRhythmMeter = (rhythm) => findMeter(rhythm)?.join("/");

// Mesures copiées, communes avec l'éditeur de grille en mesures
export const getCopiedBars = () => Grids.clipboard.bars;
export function setCopiedBars(bars) {
  Grids.clipboard.bars = bars;
}
