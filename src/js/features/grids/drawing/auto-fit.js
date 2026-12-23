/** Ajuste la taille des accords de toutes les grilles dès qu'une page change ou que l'écran tourne. */
import { fitBars } from "./fit-bars.js";
import { fitDiagonals } from "./fit-diagonals.js";

const CHANGE_DELAY = 40;
const RESIZE_DELAY = 250;

export function fitGrids(root = document) {
  fitBars(root);
  fitDiagonals(root);
}

export function watchGrids() {
  let timer = null;
  const fitAfter = (delay) => {
    clearTimeout(timer);
    timer = setTimeout(fitGrids, delay);
  };
  new MutationObserver(() => fitAfter(CHANGE_DELAY)).observe(document.body, {
    childList: true,
    subtree: true,
  });
  window.addEventListener("resize", () => fitAfter(RESIZE_DELAY));
}
