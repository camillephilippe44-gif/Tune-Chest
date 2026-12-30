/** Place à garder autour d'une feuille pour les traits au stylet qui dépassent. Calcul pur. */
import { last } from "../../shared/lists.js";
import { BARS, countRows, INK, SCORE } from "./elements.js";

/** Un trait est écrit en millièmes de la largeur de son élément. */
export const INK_UNITS = 1000;
/** Petit espace entre le trait et le bord. */
const GAP = 6;
/** Hauteur d'une ligne, en `em` : la même que dans sheet.css. */
const ROW_HEIGHTS = { [BARS]: 3.1, [INK]: 5.5, [SCORE]: 5 };
const USUAL_ROW_HEIGHT = 1.4;

const listTraces = (elements) => elements.flatMap(({ ink }) => ink || []);
const getRadius = ({ w: width = 0 }) => width / 2 + GAP;
const toPercent = (part, whole) => Number(((part / whole) * 100).toFixed(2));

/**
 * `{ left, right }`, en pour cent de la page : les mêmes pour tous les éléments, qui restent ainsi
 * alignés. La feuille rétrécit, et ses traits avec elle.
 */
export function getSideMargins(elements) {
  let left = 0;
  let right = 0;
  for (const trace of listTraces(elements)) {
    const across = trace.p.map(([x]) => x);
    const [start, end] = [Math.min(...across), Math.max(...across)];
    if (start < 0) left = Math.max(left, getRadius(trace) - start);
    if (end > INK_UNITS) right = Math.max(right, end + getRadius(trace) - INK_UNITS);
  }
  const width = INK_UNITS + left + right;
  return { left: toPercent(left, width), right: toPercent(right, width) };
}

/** `{ top, bottom }`, en `em` : au-dessus du premier élément, et sous le dernier. */
export function getEndMargins(elements) {
  if (!elements.length) return { top: 0, bottom: 0 };
  const bottomElement = last(elements);
  const highest = Math.min(0, ...listHeights(elements[0]));
  const lowest = Math.max(...listHeights(bottomElement), 0) - countRows(bottomElement);
  return {
    top: toHeight(elements[0], -highest),
    bottom: toHeight(bottomElement, Math.max(0, lowest)),
  };
}

/** Hauteurs des points, comptées en lignes. */
const listHeights = ({ ink = [] }) =>
  ink.flatMap(({ p: points, h: rowHeight = INK_UNITS }) => points.map(([, y]) => y / rowHeight));
const toHeight = ({ k: kind }, rows) =>
  Number((rows * (ROW_HEIGHTS[kind] || USUAL_ROW_HEIGHT)).toFixed(2));
