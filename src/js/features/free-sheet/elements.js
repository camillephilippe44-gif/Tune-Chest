/**
 * Éléments d'une feuille (grille libre) : `sheet.e`, dans l'ordre où ils se lisent.
 * Repères à droite des mesures : right-marks.js.
 *
 * Suite de mesures `{ id, k: "s", m: mesures, lb: repère, l2: repères des autres lignes,
 * lp: hauteur du repère (left-labels.js),
 * of: cases vides au début, ts: chiffrage }` ; titre `h` et texte `n` avec `tx` ;
 * écriture au stylet `i` ; diagrammes `d` avec `d: [{ id, n: accord, f: position, t: instrument }]` ;
 * portée `p` avec `abc`.
 * Tous peuvent porter des traits au stylet : `ink` ; couleur d'un titre, d'un texte ou des repères
 * d'une suite : `co` (element-color.js). Aucun accès à l'écran.
 */
import { createRandomId } from "../../shared/ids.js";
import { copyData } from "../../shared/lists.js";
import { splitBar } from "../../shared/music/bar-places.js";

export const BARS = "s";
export const TITLE = "h";
export const TEXT = "n";
export const INK = "i";
export const DIAGRAMS = "d";
export const SCORE = "p";

export const MAX_BARS = 64;
export const MAX_LABEL_LENGTH = 24;
const BARS_PER_ROW = 4;

const clamp = (value, lowest, highest) => Math.max(lowest, Math.min(highest, value));
export const isBars = ({ k: kind }) => kind === BARS;

/** `beats` : découpage de toutes les mesures du bloc (js/shared/music/bar-places.js). */
export function createElement(kind, barCount = 0, beats = [0]) {
  const element = { id: createRandomId("e"), k: kind };
  if (kind === BARS)
    return { ...element, m: Array.from({ length: barCount }, () => splitBar([], beats).bar) };
  if (kind === SCORE) return element;
  return kind === DIAGRAMS ? { ...element, d: [] } : { ...element, tx: "" };
}

export const copyElement = (element) => ({ ...copyData(element), id: createRandomId("e") });

/** Une suite de moins de 4 mesures peut se décaler vers la droite. */
export const getMaxOffset = (element) =>
  isBars(element) ? Math.max(0, BARS_PER_ROW - element.m.length) : 0;
export const getOffset = (element) => Math.min(element.of || 0, getMaxOffset(element));
export function setOffset(element, offset) {
  const allowed = clamp(offset, 0, getMaxOffset(element));
  if (allowed) element.of = allowed;
  else delete element.of;
}

export const countLines = (text) => Math.max(1, String(text || "").split("\n").length);
export function countRows(element) {
  if (isBars(element)) return Math.ceil((element.m.length + getOffset(element)) / BARS_PER_ROW);
  return element.k === TEXT ? countLines(element.tx) : 1;
}

/** Repère écrit à gauche d'une ligne : « A », « Intro »… */
export const getLabel = (element, row) => (row ? element.l2?.[row] : element.lb) || "";
export function setLabel(element, row, text) {
  const label = String(text || "")
    .trim()
    .slice(0, MAX_LABEL_LENGTH);
  if (!row) {
    if (label) element.lb = label;
    else delete element.lb;
    return;
  }
  const others = { ...element.l2, [row]: label };
  if (!label) delete others[row];
  if (Object.keys(others).length) element.l2 = others;
  else delete element.l2;
}
export const listLabels = (elements) =>
  elements
    .filter(isBars)
    .flatMap(({ lb: first, l2: others }) => [first, ...Object.values(others || {})])
    .filter(Boolean);

export function changeBarCount(element, change) {
  if (change > 0 && element.m.length < MAX_BARS) element.m.push([]);
  if (change < 0 && element.m.length > 1) element.m.pop();
  setOffset(element, element.of || 0);
}

/** Toutes les mesures de la feuille, dans l'ordre : `[{ elementId, barIndex }]`. */
export const listBars = (elements) =>
  elements
    .filter(isBars)
    .flatMap(({ id: elementId, m: bars }) => bars.map((_, barIndex) => ({ elementId, barIndex })));

/** Tout ce qui est écrit dans les mesures, sans les prolongations. */
export const listWrittenChords = (elements) =>
  elements
    .filter(isBars)
    .flatMap(({ m: bars }) => bars.flat())
    .filter((chord) => chord && chord !== "%");

/** Retire les blocs d'écriture et de diagrammes restés vides. */
export const removeEmptyBlocks = (elements) =>
  elements.filter((element) => {
    if (element.k === INK) return element.ink?.length;
    return element.k !== DIAGRAMS || element.d?.length;
  });

/** Change la place d'un élément. `offset` : décalage voulu d'une suite courte. */
export function moveElement(elements, id, position, offset) {
  const index = elements.findIndex((element) => element.id === id);
  if (index < 0) return;
  const [element] = elements.splice(index, 1);
  setOffset(element, offset);
  elements.splice(position, 0, element);
}
