/**
 * Mesures d'une grille : `grid.m`, par blocs de 8. `grid.rep[bloc]` : nombre de fois où le bloc est
 * joué ; `grid.k` : nombre de mesures par ligne.
 */
export const BLOCK_SIZE = 8;
const DEFAULT_BARS_PER_LINE = 4;

export const getBarsPerLine = (grid) => grid.k || DEFAULT_BARS_PER_LINE;
export const getBlockOf = (barIndex) => Math.floor(barIndex / BLOCK_SIZE);
export const countBlocks = (barCount) => Math.ceil(barCount / BLOCK_SIZE);
export const getRepeat = (grid, block) => grid.rep?.[block] || 1;
export const hasRepeats = (grid) => Boolean(grid.rep?.some((repeat) => repeat > 1));

/** `[{ index, start, end, repeat }]` */
export function listBlocks(grid) {
  const barCount = grid.m?.length || 0;
  return Array.from({ length: countBlocks(barCount) }, (_, index) => ({
    index,
    start: index * BLOCK_SIZE,
    end: Math.min(barCount, (index + 1) * BLOCK_SIZE),
    repeat: getRepeat(grid, index),
  }));
}

export const listIndexes = (start, end) =>
  Array.from({ length: end - start }, (_, offset) => start + offset);

/** Numéros des mesures dans l'ordre où elles sont jouées, reprises comprises. */
export const listPlayedBars = (grid) =>
  listBlocks(grid).flatMap(({ start, end, repeat }) =>
    Array(repeat).fill(listIndexes(start, end)).flat(),
  );

export function setRepeats(grid, repeats) {
  if (repeats?.some((repeat) => repeat > 1)) grid.rep = [...repeats];
  else delete grid.rep;
}
