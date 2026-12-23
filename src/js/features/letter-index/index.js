/** Index alphabétique à gauche de Mes morceaux, À apprendre, Suites et Grilles. */
import { getScreenRoot } from "../../bridges/common.js";
import { refreshLetterIndex } from "./letter-index.js";

/** Attente après un changement de l'écran, pour ne pas recalculer à chaque carte ajoutée. */
const REFRESH_DELAY_MS = 120;

let timer;
const observer = new MutationObserver(() => {
  clearTimeout(timer);
  timer = setTimeout(refreshLetterIndex, REFRESH_DELAY_MS);
});
observer.observe(getScreenRoot(), { childList: true, subtree: true });
