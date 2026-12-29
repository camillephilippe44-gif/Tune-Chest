/**
 * Mesures choisies dans l'éditeur : une seule, ou une suite. Aucun accès à l'écran.
 *
 * `current` : la mesure où l'on écrit ; `range` : `{ first, last }`, ou `null` ; `isExtending` : le
 * prochain toucher choisit jusqu'où va la suite ; `isSelecting` : après un appui long, chaque toucher
 * agrandit ou réduit la suite, qui part de son ancre.
 */
import { BLOCK_SIZE, listIndexes } from "./blocks.js";

export const createSelection = () => ({
  current: 0,
  range: null,
  isExtending: false,
  isSelecting: false,
});

export function selectBar(selection, index) {
  Object.assign(selection, { current: index, range: null, isExtending: false, isSelecting: false });
}

export function selectRange(selection, from, to) {
  const first = Math.min(from, to);
  const last = Math.max(from, to);
  Object.assign(selection, {
    current: first,
    range: last > first ? { first, last } : null,
    isExtending: false,
    isSelecting: false,
  });
}

/** Appui long : une suite, même d'une seule mesure, que les touchers suivants changent. */
export function selectFrom(selection, anchor, index) {
  selectRange(selection, anchor, index);
  const range = selection.range || { first: anchor, last: anchor };
  Object.assign(selection, { range: { ...range, anchor }, isSelecting: true });
}

/** Étend la suite d'une mesure ou plus, ou la réduit si l'on revient vers la première choisie. */
export function extendSelection(selection, step, barCount) {
  const { current, range } = selection;
  const anchor = range ? (range.anchor ?? range.first) : current;
  let cursor = current;
  if (range) cursor = anchor === range.first ? range.last : range.first;
  selectRange(selection, anchor, Math.max(0, Math.min(barCount - 1, cursor + step)));
  if (selection.range) selection.range.anchor = anchor;
}

export function selectBlock(selection, barCount) {
  const first = Math.floor(selection.current / BLOCK_SIZE) * BLOCK_SIZE;
  selectRange(selection, first, Math.min(barCount, first + BLOCK_SIZE) - 1);
}

/** Toucher une mesure. `extends` : la touche Majuscule est enfoncée. */
export function touchBar(selection, index, { extends: isExtended = false } = {}) {
  const { range, current, isExtending } = selection;
  if (selection.isSelecting) selectFrom(selection, range.anchor, index);
  else if (isExtending || isExtended) selectRange(selection, range?.first ?? current, index);
  else if (range && (index === range.first - 1 || index === range.last + 1)) {
    selectRange(selection, Math.min(range.first, index), Math.max(range.last, index));
  } else selectBar(selection, index);
}

export const listSelected = ({ range, current }) =>
  range ? listIndexes(range.first, range.last + 1) : [current];

/** À appeler quand la grille a changé de longueur. */
export function keepInside(selection, barCount) {
  const lastBar = Math.max(0, barCount - 1);
  if (selection.range && selection.range.last > lastBar) {
    Object.assign(selection, { range: null, isSelecting: false });
  }
  selection.current = Math.min(selection.current, lastBar);
}
