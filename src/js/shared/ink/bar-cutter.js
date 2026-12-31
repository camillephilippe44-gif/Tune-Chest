/**
 * Découper une mesure d'un trait au stylet, ou enlever ce qu'on griffonne : commun au stylet sans
 * mode (split-pen.js) et à l'écriture des accords (chord-pen.js).
 *
 * `read` : `{ key, bar, isTriple, isCounterclockwise, isSlanted }`, la mesure de la case `cell`.
 */
import { addStroke, isCorner, readShape, recutBar } from "../music/drawn-splits.js";
import { eraseLines, mergeBar } from "../music/erased-splits.js";
import { eraseChords, findScribbledChords } from "./scribbled-chords.js";

/** `onChange(cell, bar)` : la mesure découpée, ou ce qu'il en reste. */
export function createBarCutter(onChange) {
  /** Demi-traits de la dernière mesure dessinée : une croix se trace en deux fois. */
  let memory = null;
  return { erase, split };

  /** L'accord visé, sinon le trait, sinon les accords recouverts ; `false` si rien n'est rayé. */
  function erase(cell, read, points) {
    const { bar } = read;
    const { parts, isAimed } = findScribbledChords(cell, bar, points);
    const shape = isAimed ? null : eraseLines(bar, toCellUnits(points, getBounds(cell)), read);
    if (!shape && !parts.length) return false;
    memory = null;
    onChange(cell, shape ? mergeBar(bar, shape) : eraseChords(bar, parts));
    return true;
  }

  /** Rend `false` si le trait ne ressemble à aucun découpage. */
  function split(cell, { key, bar, isTriple, isCounterclockwise, isSlanted }, points) {
    const isSame = memory?.key === key && memory.shape === readShape(bar, isTriple);
    const drawn = isSame ? memory.rays : null;
    const options = { isTriple, isCounterclockwise, isSlanted, drawn };
    const added = addStroke(bar, toCellUnits(points, getBounds(cell)), options);
    if (!added) return false;
    const shape = added.shape || readShape(bar, isTriple);
    memory = { key, shape, rays: added.rays };
    if (added.shape) onChange(cell, recutBar(bar, shape, isTriple));
    return true;
  }
}

/** Angle qui découpe une mesure en diagonales ; `bounds` : la case à l'écran. */
export const isCuttingCorner = (points, bounds, { isSlanted }) =>
  isSlanted && isCorner(toCellUnits(points, bounds));

const getBounds = (cell) => cell.getBoundingClientRect();

/** De -1 à 1 dans la case, le haut vers 1. */
function toCellUnits(points, { left, top, width, height }) {
  return points.map(([x, y]) => [((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2]);
}
