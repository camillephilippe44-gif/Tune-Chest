/** Pont vers l'ancien code : ce dont les grilles libres ont besoin. */
/* global sgBy, sgOg, zFrom, cpOf, createCapoControls, gAltSeg, gAltCell, GALT, GAL, fitGalt, RESTSVG,
   chTxt, chRaw, chUnSym, chDisp, gPal, keyRM, hwParse, chPrev, RHY */
/* global GCLIP:writable */
import { toElement } from "./legacy.js";

const SVG = "http://www.w3.org/2000/svg";

// Chansons
export const findSong = (id) => sgBy(id);
export const hasCellGrid = (song) => sgOg(song);
export const convertCellGrid = (grid) => zFrom(grid);
/** Demi-tons entre les accords entendus et les positions jouées avec le capo. */
export const getCapoShift = (song) => (song ? cpOf(song) : 0);
export const createSongCapo = (song, onChange) => createCapoControls(song, onChange);

// Dessin d'une mesure (js/features/grids/display.js)
/** Réglage « Cases coupées en biais », comme dans les grilles irlandaises. */
export const areCellsSlanted = () => GALT;
/** Découpage d'une mesure, et place de chaque accord : `[gauche, bas, droite, haut]` de -1 à 1. */
export function describeSplit(bar) {
  const { key: shape, L: layout } = gAltSeg(bar.length ? bar : [""], {});
  return { shape, areas: layout[1] };
}
export const createSlantedCell = (bar, semitones) =>
  toElement(gAltCell(bar.length ? bar : [""], {}, semitones, false));
/** Adapte la taille des accords à celle des cases. */
export const fitSlantedCells = (root) => fitGalt(root);

/** Petit dessin d'un découpage, pour les boutons. */
export function createSplitIcon(shape) {
  const icon = document.createElementNS(SVG, "svg");
  icon.setAttribute("viewBox", "-1.05 -1.05 2.1 2.1");
  icon.setAttribute("aria-hidden", "true");
  icon.append(createShape("rect", { x: -1, y: -1, width: 2, height: 2 }));
  for (const [x1, y1, x2, y2] of GAL[shape][0]) {
    icon.append(createShape("line", { x1, y1: -y1, x2, y2: -y2 }));
  }
  return icon;
}
function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

// Accords
export const createRest = () => toElement(RESTSVG);
/** Accord en texte simple, avec les symboles choisis dans les réglages (Δ, °…). */
export const formatChord = (chord) => chDisp(chord);
/** Accord tel qu'on le tape : les décalages deviennent des flèches. */
export const formatTypedChord = (chord) => chTxt(chord);
/** Lit des accords tapés, séparés par des espaces ou des virgules. */
export const readTypedChords = (text) =>
  chRaw(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((chord) => chUnSym(chord));
/** Accords les plus courants d'une tonalité, comme « E dor ». */
export const listUsualChords = (key) => gPal(key);
export const isKnownKey = (key) => Boolean(keyRM(key));
export const playChord = (chord) => chPrev(chord);
/** Lit une écriture au stylet : `{ chords, isUnclear }`. */
export function readHandwriting(text, usualChords) {
  const { c: chords, bad } = hwParse(text, usualChords);
  return { chords, isUnclear: Boolean(bad) };
}
/** Chiffrage d'un rythme : `jig` → `6/8`. */
export const getRhythmMeter = (rhythm) => RHY[rhythm]?.slice(0, 2).join("/");

// Mesures copiées, communes avec l'éditeur de grille en mesures
export const getCopiedBars = () => GCLIP;
export function setCopiedBars(bars) {
  GCLIP = bars;
}
