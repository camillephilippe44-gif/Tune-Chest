/** Ce dont les grilles libres ont besoin. */
import { app } from "./registry.js";
import { readSymbols } from "../shared/music/chord-names.js";
import { listKeyChords } from "../shared/music/key-chords.js";
import { parseKey } from "../shared/music/keys.js";
import { findMeter } from "../shared/music/rhythms.js";
import { formatTypedChord, readTypedText } from "../shared/chord-timing.js";

export { formatTypedChord };

// Chansons
export const findSong = (id) => app.findSong(id);
export const hasCellGrid = (song) => app.hasCellGrid(song);
export const convertCellGrid = (grid) => app.convertCellGrid(grid);
/** Même chose pour un set du groupe : `capo` et tonalité du premier morceau. */
export const getSetCapoShift = (capo, key) => app.getSetShift(capo, key);
/** Écart entre les accords entendus et les positions jouées avec le capo : `{ semitones, spelling }`. */
export const getCapoShift = (song) => (song ? app.getSongShift(song) : { semitones: 0 });
/** Faux si je n'ai pas d'instrument à capo dans le groupe de cette chanson. */
export const canUseSongCapo = (song) => app.canUseSongCapo(song);
export const createSongCapo = (song, onChange) => app.createCapoControls(song, onChange);

// Portées d'une partition libre
export { arrangeBars } from "../shared/abc/bars-per-line.js";
export { renderPlayableScore } from "./tune.js";
/** `place` : « feuille|élément », pour reprendre un brouillon. */
export const openBlockEditor = ({ title, abc, place, onSave }) =>
  app.openScoreEditor(null, {
    title,
    abc,
    dk: "free",
    tid: place,
    blank: true,
    fillsRests: true,
    onSave,
  });

// Dessin d'une mesure (js/features/grids/drawing/)
/** Réglage « Cases coupées en biais », comme dans les grilles irlandaises. */
export const areCellsSlanted = () => app.grids.areBarsDiagonal();
/** `{ icon, title }` du bouton, avec le sens choisi dans les réglages. */
export const describeDiagonals = () => app.grids.describeDiagonals();
export const toggleSlantedCells = () => app.grids.toggleDiagonal();
/** Découpage d'une mesure, et place de chaque accord : `[gauche, bas, droite, haut]` de -1 à 1. */
export function describeSplit(bar) {
  const { shape, areas } = app.grids.splitBar(bar.length ? bar : [""]);
  return { shape, areas };
}
export const createSlantedCell = (bar, { semitones, spelling }) =>
  app.grids.createDiagonalBar(bar.length ? bar : [""], { capo: semitones, spelling });
/** Colore la place à remplir d'une case coupée en biais. */
export const createPlaceMark = (bar, part) => app.grids.createPlaceMark(bar, part);
/** Place de l'accord le plus proche du doigt. */
export const findTouchedPlace = (bar, cell, event) => app.grids.findTouchedPlace(bar, cell, event);
/** Adapte la taille des accords à celle des cases. */
export const fitSlantedCells = (root) => app.grids.fitGrids(root);

/** Sens de lecture des mesures coupées en diagonales. */
export const isCounterclockwise = () => app.grids.isCounterclockwise();
/** Petit dessin d'un découpage, pour les boutons. */
export const createSplitIcon = (shape) => app.grids.createSplitIcon(shape);

// Accords
export const createRest = () => app.grids.createRest();
/** Lit des accords tapés, séparés par des espaces ou des virgules. */
export const readTypedChords = (text) =>
  readTypedText(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(readSymbols);
/** Accords les plus courants d'une tonalité, comme « E dor ». */
export const listUsualChords = (key) => listKeyChords(key);
export const isKnownKey = (key) => Boolean(parseKey(key));
export const playChord = (chord) => app.grids.previewChord(chord);
/** Chiffrage d'un rythme : `jig` → `6/8`. */
export const getRhythmMeter = (rhythm) => findMeter(rhythm)?.join("/");

/** Toutes les grilles du morceau, ＋, étoile et suppression (js/features/grids/grid-bar.js). */
export const createGridBar = (tune, shown, actions) =>
  app.grids.createGridBar(tune, shown, actions);

// Mesures copiées, communes avec l'éditeur de grille en mesures
export const getCopiedBars = () => app.grids.clipboard.bars;
export function setCopiedBars(bars) {
  app.grids.clipboard.bars = bars;
}
