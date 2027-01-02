/** Groupes de mesures de l'aperçu, et place du cadre. Longueurs en pixels ; aucun accès à l'écran. */
export const BARS_PER_GROUP = 8;

/**
 * `starts` : `[{ number, x }]`, début de chaque mesure numérotée ; `width` : longueur de la portée.
 * Le premier groupe contient aussi la clé et la levée. Rend `[{ start, end }]`.
 */
export function listGroups(starts, width) {
  const edges = starts
    .filter(({ number }) => number > 1 && (number - 1) % BARS_PER_GROUP === 0)
    .map(({ x }) => x);
  return [0, ...edges].map((start, index) => ({ start, end: edges[index] ?? width }));
}

/** Groupe au milieu de ce qu'on voit ; à la fin de la portée, le dernier même s'il est court. */
export function findGroup(groups, { left, visible, width }) {
  if (left <= 0) return 0;
  if (left + visible >= width - 1) return groups.length - 1;
  const middle = left + visible / 2;
  return groups.reduce((best, { start }, index) => (start <= middle ? index : best), 0);
}

/** Le cadre ne sort pas de son groupe. */
export const keepInside = ({ start, end }, left, visible) =>
  Math.max(start, Math.min(left, end - visible));
