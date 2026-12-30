/**
 * Montrer une partie seulement d'une feuille : chaque élément, ou chaque ligne d'une suite de
 * mesures, a un nom (son `id`, suivi du numéro de la ligne). Aucun accès à l'écran.
 */
import { copyData } from "../../shared/lists.js";
import { countRows, getLabel, getOffset, isBars } from "./elements.js";
import { INK_UNITS } from "./ink-margins.js";
import { hasLabelPerRow } from "./left-labels.js";
import { findMark } from "./right-marks.js";

const BARS_PER_ROW = 4;

const listRows = (element) => Array.from({ length: countRows(element) }, (_, row) => row);
const hasRows = (element) => isBars(element) && countRows(element) > 1;
const nameRow = ({ id }, row) => `${id}:${row}`;

const listNames = (element) =>
  hasRows(element) ? listRows(element).map((row) => nameRow(element, row)) : [element.id];
export const listPieces = ({ e: elements = [] }) => elements.flatMap(listNames);

/** Une seule ligne de la suite, avec son repère, son texte de droite et ses traits. */
function takeRow(element, row) {
  const offset = getOffset(element);
  const start = Math.max(0, row * BARS_PER_ROW - offset);
  const { id, k, ts } = element;
  const label = getLabel(element, hasLabelPerRow(element) ? row : 0);
  const mark = findMark(element, row);
  const ink = takeInk(element, row);
  return {
    id,
    k,
    m: element.m.slice(start, (row + 1) * BARS_PER_ROW - offset),
    ...(ts && { ts }),
    ...(label && { lb: label }),
    ...(mark && { rm: { 0: { t: mark.text } } }),
    ...(!row && offset && { of: offset }),
    ...(ink.length && { ink }),
  };
}

/** Traits dont le milieu est sur cette ligne, ramenés sur la première. */
function takeInk({ ink = [], ...element }, row) {
  const lastRow = countRows(element) - 1;
  return ink.flatMap((trace) => {
    const { p: points, h: height = INK_UNITS } = trace;
    const middle = points.reduce((total, [, y]) => total + y, 0) / points.length;
    const written = Math.max(0, Math.min(lastRow, Math.floor(middle / height)));
    if (written !== row) return [];
    const moved = points.map(([x, y, ...others]) => [x, y - row * height, ...others]);
    return [{ ...copyData(trace), p: moved }];
  });
}

/** Feuille avec les parties nommées dans `names` ; rien de connu : la feuille entière. */
export function takePieces(sheet, names) {
  const known = new Set(listPieces(sheet).filter((name) => names.includes(name)));
  if (!known.size) return sheet;
  const elements = sheet.e.flatMap((element) => {
    const kept = listNames(element).filter((name) => known.has(name));
    if (kept.length === listNames(element).length) return [element];
    return listRows(element)
      .filter((row) => known.has(nameRow(element, row)))
      .map((row) => takeRow(element, row));
  });
  return { ...sheet, e: elements };
}
