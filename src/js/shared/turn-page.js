/** Avancer d'un écran dans une zone qui défile. */

/** Une partie de l'écran d'avant reste visible : on ne perd pas sa ligne. */
const PAGE_RATIO = 0.85;
const TOLERANCE = 4;

/**
 * `direction` : 1 vers la suite, -1 vers le début ; `ratio` : part de la zone à faire avancer. Rend `false`
 * si l'on est déjà au bout.
 */
export function turnPage(scroller, direction, ratio = PAGE_RATIO) {
  const { scrollTop, clientHeight, scrollHeight } = scroller;
  const remaining = direction > 0 ? scrollHeight - clientHeight - scrollTop : scrollTop;
  if (remaining <= TOLERANCE) return false;
  scroller.scrollBy({ top: direction * clientHeight * ratio, behavior: "smooth" });
  return true;
}
