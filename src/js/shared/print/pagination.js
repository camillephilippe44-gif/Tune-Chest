/** Partage d'une setlist ou d'une grille entre les pages. Calcul pur, testé. */
import { last } from "../lists.js";

/**
 * `blocks` : `[{ top, bottom }]`, dans l'ordre ; un bloc n'est jamais coupé. Rend les pages :
 * `[{ top, first, last }]`, avec les numéros du premier et du dernier bloc.
 */
export function paginate(blocks, pageHeight) {
  const pages = [];
  blocks.forEach(({ top, bottom }, index) => {
    const page = last(pages);
    if (page && bottom - page.top <= pageHeight) page.last = index;
    else pages.push({ top, first: index, last: index });
  });
  return pages;
}

const PRECISION = 0.01;

/** Plus grande échelle, entre deux bornes, qui convient à la fonction reçue. */
export function findLargestScale(fits, { min, max }) {
  if (fits(max)) return max;
  let low = min;
  let high = max;
  while (high - low > PRECISION) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}
