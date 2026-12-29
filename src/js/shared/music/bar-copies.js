/** Mesures dupliquées, pour les deux éditeurs de grille. Aucun accès à l'écran. */
import { listParts } from "./bar-places.js";

/** Une mesure découpée mais sans accord est vide aussi. */
export const isBarEmpty = (bar) => listParts(bar).every(({ chord }) => !chord);

/**
 * Écrit `copies` à partir de `start` : dans les mesures qui suivent si elles sont vides, sinon en
 * ajoutant des mesures. Rend le nombre de mesures ajoutées devant celles qui suivaient.
 */
export function placeCopies(bars, start, copies) {
  const following = bars.slice(start, start + copies.length);
  const isFree = following.every(isBarEmpty);
  bars.splice(start, isFree ? following.length : 0, ...copies);
  return isFree ? 0 : copies.length;
}
