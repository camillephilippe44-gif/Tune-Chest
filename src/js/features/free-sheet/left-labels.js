/**
 * Repère à gauche d'une suite de mesures : « A », « Intro »… Un seul pour toute la suite, centré en
 * hauteur, ou un par ligne. Aucun accès à l'écran.
 *
 * Champ lp de la suite : rien ou CENTERED, centré ; un nombre, sa hauteur en demi-lignes (0 : face à
 * la première ligne, 1 : entre les deux premières…) ; PER_ROW, un repère par ligne. Une suite sans lp
 * qui a déjà des repères sur ses autres lignes (l2) les garde ligne par ligne.
 */
import { countRows, getLabel } from "./elements.js";

const CENTERED = "c";
const PER_ROW = "l";

export function hasLabelPerRow(element) {
  if (countRows(element) < 2) return false;
  return element.lp === PER_ROW || (element.lp === undefined && Boolean(element.l2));
}

const getCenter = (element) => countRows(element) - 1;
const getLowest = (element) => getCenter(element) * 2;

/** Hauteur du repère, en demi-lignes. */
export const getLabelPosition = (element) =>
  Number.isInteger(element.lp) ? Math.min(element.lp, getLowest(element)) : getCenter(element);

export const isLabelCentered = (element) => getLabelPosition(element) === getCenter(element);

/** Centré, la hauteur n'est pas notée : le repère reste au milieu si la suite change de longueur. */
function centerLabel(element) {
  if (element.l2) element.lp = CENTERED;
  else delete element.lp;
}

export const canMoveLabel = (element, step) => {
  const position = getLabelPosition(element) + step;
  if (!element.lb || position < 0) return false;
  return position <= getLowest(element);
};

/** `step` : -1 pour monter d'une demi-ligne, 1 pour descendre. */
export function moveLabel(element, step) {
  if (!canMoveLabel(element, step)) return;
  element.lp = getLabelPosition(element) + step;
  if (isLabelCentered(element)) centerLabel(element);
}

/** Les repères des autres lignes sont gardés, pour les retrouver en revenant ligne par ligne. */
export function setLabelPerRow(element, isPerRow) {
  if (isPerRow) {
    element.lp = PER_ROW;
    return;
  }
  const rows = Array.from({ length: countRows(element) }, (_, row) => row);
  const label = rows.map((row) => getLabel(element, row)).find(Boolean);
  if (label) element.lb = label;
  centerLabel(element);
}
