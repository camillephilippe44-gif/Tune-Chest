/** Ordre des pages du Live : la setlist et les titres choisis. Calcul pur, testé. */

/** La page de la setlist, dans un ordre fait de positions de titres. */
export const SUMMARY = null;

/**
 * `titles` : positions des titres à ouvrir, dans l'ordre. Alterné : la setlist revient après chaque
 * titre. Sinon elle n'y est qu'une fois, juste après le titre `summaryAfter`.
 */
export function orderPages(titles, { isAlternating, summaryAfter = -1 }) {
  if (isAlternating) return [SUMMARY, ...titles.flatMap((title) => [title, SUMMARY])];
  const before = titles.filter((title) => title <= summaryAfter);
  return [...before, SUMMARY, ...titles.slice(before.length)];
}

/** Titres de part et d'autre d'une page : `{ previous, next }`, absents aux deux bouts. */
export function findNeighbours(order, position) {
  const isTitle = (page) => page !== SUMMARY;
  return {
    previous: order.slice(0, position).filter(isTitle).pop(),
    next: order.slice(position + 1).find(isTitle),
  };
}

/**
 * Titres qui viennent, vus de la setlist : ceux que je n'ouvre pas, jusqu'au prochain que j'ouvre ;
 * s'il n'y en a aucun, ce prochain titre. `count` : nombre de titres.
 */
export function listComing({ previous = -1, next }, count) {
  const end = next ?? count;
  const skipped = Array.from(
    { length: Math.max(0, end - previous - 1) },
    (_, i) => previous + 1 + i,
  );
  if (skipped.length || next === undefined) return skipped;
  return [next];
}

/** `place` : `{ title, isOnSummary }` ; un titre qui n'est plus choisi mène à la setlist. */
export function findPosition(order, { title, isOnSummary }) {
  const position = isOnSummary ? -1 : order.indexOf(title);
  if (position >= 0) return position;
  const next = order.findIndex((page) => page !== SUMMARY && page > title);
  return order.lastIndexOf(SUMMARY, next < 0 ? order.length : next);
}
