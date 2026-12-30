/**
 * Repères écrits à droite d'une suite de mesures : « ×2 » ou un petit texte, pour une ligne ou
 * plusieurs réunies par une accolade. Aucun accès à l'écran.
 *
 * `element.rm` : `{ [première ligne]: { t: texte, n: nombre de lignes } }`. Une ancienne répétition,
 * `element.rp`, se lit comme un « ×N » pour toute la suite ; elle est remplacée au premier changement.
 */
import { countRows, MAX_LABEL_LENGTH } from "./elements.js";

export const REPEAT_TWICE = "×2";
export const REPEATS = [REPEAT_TWICE, "×3", "×4"];

/** « x2 » tapé au clavier est le même repère que le bouton « ×2 ». */
const readRepeat = (text) => String(text || "").replace(/^\s*x\s*(\d+)\s*$/i, "×$1");

/** `[{ row, text, span }]`, dans l'ordre des lignes. */
export function listMarks(element) {
  const rowCount = countRows(element);
  if (!element.rm)
    return element.rp > 1 ? [{ row: 0, text: `×${element.rp}`, span: rowCount }] : [];
  return Object.entries(element.rm)
    .map(([row, { t: text, n: span = 1 }]) => ({ row: Number(row), text: readRepeat(text), span }))
    .filter(({ row }) => row < rowCount)
    .map((mark) => ({ ...mark, span: Math.min(mark.span, rowCount - mark.row) }));
}

const isOn =
  (row) =>
  ({ row: first, span }) =>
    row >= first && row < first + span;

/** Repère de cette ligne, ou de l'accolade qui la contient. */
export const findMark = (element, row) => listMarks(element).find(isOn(row));

function writeMarks(element, marks) {
  delete element.rp;
  delete element.rm;
  if (!marks.length) return;
  element.rm = Object.fromEntries(
    marks.map(({ row, text, span }) => [row, span > 1 ? { t: text, n: span } : { t: text }]),
  );
}

/** Un texte vide enlève le repère. */
export function setMark(element, row, text) {
  const mark = findMark(element, row) || { row, span: 1 };
  const others = listMarks(element).filter((other) => other.row !== mark.row);
  const label = readRepeat(text).trim().slice(0, MAX_LABEL_LENGTH);
  writeMarks(element, label ? [...others, { ...mark, text: label }] : others);
}

/** L'accolade peut-elle prendre la ligne suivante ? */
export function canExtendMark(element, row) {
  const mark = findMark(element, row);
  return Boolean(mark) && mark.row + mark.span < countRows(element);
}

/** Étend le repère à la ligne suivante, dont il remplace le repère ; ou le ramène à une ligne. */
export function setMarkExtended(element, row, isExtended) {
  const mark = findMark(element, row);
  if (!mark) return;
  const span = isExtended ? Math.min(mark.span + 1, countRows(element) - mark.row) : 1;
  const changed = { ...mark, span };
  const others = listMarks(element).filter(
    (other) => other.row !== mark.row && !isOn(other.row)(changed),
  );
  writeMarks(element, [...others, changed]);
}
