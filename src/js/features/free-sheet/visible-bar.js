/** En changeant de mode, les cases changent de taille : la première mesure visible reste en place. */
import { findFirstVisible, rememberPlace } from "../../shared/ink/still-page.js";

/** `{ place, putBack }` ; `place` : `{ elementId, barIndex }`, ou `null` sans mesure à l'écran. */
export function holdVisibleBar(scroller) {
  const cell = findFirstVisible(scroller, scroller.querySelectorAll("[data-element] [data-bar]"));
  if (!cell) return { place: null, putBack() {} };
  const { element: elementId } = cell.closest("[data-element]").dataset;
  const barIndex = Number(cell.dataset.bar);
  const selector = `[data-element="${elementId}"] [data-bar="${barIndex}"]`;
  const putBack = rememberPlace(scroller, () => scroller.querySelector(selector));
  return { place: { elementId, barIndex }, putBack };
}
