/** Changements de mesures dans une grille. Aucun accès à l'écran. */
import { copyData } from "../../../shared/lists.js";
import { placeCopies } from "../../../shared/music/bar-copies.js";
import { BLOCK_SIZE, countBlocks, getRepeat, listIndexes, setRepeats } from "./blocks.js";

const isEmpty = (bar) => !bar?.length;

/** Reprises des blocs, complétées pour toutes les mesures. */
const listRepeats = (grid) =>
  listIndexes(0, countBlocks(grid.m.length)).map((block) => getRepeat(grid, block));

export const copyBars = (grid, indexes) => indexes.map((index) => [...(grid.m[index] || [])]);

export function clearBars(grid, indexes) {
  for (const index of indexes) grid.m[index] = [];
}

/** Écrit des mesures copiées à partir de `start` ; allonge la grille s'il le faut. */
export function pasteBars(grid, bars, start) {
  while (grid.m.length < start + bars.length) grid.m.push([]);
  bars.forEach((bar, offset) => {
    grid.m[start + offset] = [...bar];
  });
}

/** Écrit la même suite juste après. Rend la première mesure de la copie. */
export function duplicateBars(grid, first, last) {
  const repeats = listRepeats(grid);
  const start = last + 1;
  const added = placeCopies(grid.m, start, copyData(grid.m.slice(first, start)));
  if (start % BLOCK_SIZE === 0 && added % BLOCK_SIZE === 0) {
    repeats.splice(start / BLOCK_SIZE, 0, ...Array(added / BLOCK_SIZE).fill(1));
  }
  const blocks = listIndexes(0, countBlocks(grid.m.length));
  setRepeats(
    grid,
    blocks.map((block) => repeats[block] || 1),
  );
  return start;
}

/** Mesure vide juste après celle-ci. Rend son numéro. */
export function insertBar(grid, index) {
  const repeats = listRepeats(grid);
  grid.m.splice(index + 1, 0, []);
  const blocks = listIndexes(0, countBlocks(grid.m.length));
  setRepeats(
    grid,
    blocks.map((block) => repeats[block] || 1),
  );
  return index + 1;
}

/** Les blocs qui gardent au moins une mesure gardent leur reprise. */
export function removeBars(grid, indexes) {
  const removed = new Set(indexes);
  const keptRepeats = listRepeats(grid).filter((repeat, block) => {
    const start = block * BLOCK_SIZE;
    const end = Math.min(grid.m.length, start + BLOCK_SIZE);
    return listIndexes(start, end).some((index) => !removed.has(index));
  });
  grid.m = grid.m.filter((bar, index) => !removed.has(index));
  if (!grid.m.length) grid.m = [[]];
  const blocks = listIndexes(0, countBlocks(grid.m.length));
  setRepeats(
    grid,
    blocks.map((block) => keptRepeats[block] || 1),
  );
}

export const NOTHING_REMOVED = "";
export const EMPTY_REMOVED = "empty";
export const SAME_REMOVED = "same";

/**
 * Joue un bloc deux fois, ou de nouveau une seule. Le bloc suivant est retiré s'il est vide, ou s'il
 * répétait celui-ci : rend `EMPTY_REMOVED` ou `SAME_REMOVED`.
 */
export function toggleRepeat(grid, block) {
  const repeats = listRepeats(grid);
  repeats[block] = repeats[block] > 1 ? 1 : 2;
  let removed = NOTHING_REMOVED;
  const start = block * BLOCK_SIZE;
  const end = start + BLOCK_SIZE;
  const next = grid.m.slice(end, end + BLOCK_SIZE);
  if (repeats[block] === 2 && next.length) {
    if (next.every(isEmpty)) removed = EMPTY_REMOVED;
    else if (JSON.stringify(next) === JSON.stringify(grid.m.slice(start, end)))
      removed = SAME_REMOVED;
  }
  if (removed) {
    grid.m.splice(end, next.length);
    repeats.splice(block + 1, 1);
  }
  setRepeats(grid, repeats);
  return removed;
}

/** Écrit en entier un bloc répété. Rend `false` si le bloc n'a pas 8 mesures. */
export function unfoldBlock(grid, block) {
  const start = block * BLOCK_SIZE;
  const end = start + BLOCK_SIZE;
  const bars = grid.m.slice(start, end);
  if (bars.length !== BLOCK_SIZE) return false;
  const repeats = listRepeats(grid);
  const count = repeats[block];
  const copies = Array.from({ length: count - 1 }, () => copyData(bars)).flat();
  grid.m.splice(end, 0, ...copies);
  repeats.splice(block, 1, ...Array(count).fill(1));
  setRepeats(grid, repeats);
  return true;
}
