/**
 * Fenêtres pour lire et jouer : flèches, Page ↑ ↓, Début et Fin font défiler la page, même si l'on n'a
 * pas cliqué dedans. Les pédales tourne-page envoient ces mêmes touches.
 */
import { hasModifier } from "../../shared/keyboard.js";
import { turnPage } from "../../shared/turn-page.js";

const MAIN_SCREEN = "#v";
const EDITORS = ".score-editor, .grid-editor, .chord-editor";
const LINE = 70;
const WITH_OWN_KEYS = "input, select, textarea, [contenteditable='true'], [role='button']";

export function readScrollKey(event) {
  if (hasModifier(event) || event.shiftKey || event.target.matches?.(WITH_OWN_KEYS)) return;
  const move = MOVES[event.key];
  const scroller = move && findScroller();
  if (!scroller) return;
  event.preventDefault();
  move(scroller);
}

const MOVES = {
  ArrowDown: (scroller) => scroller.scrollBy({ top: LINE }),
  ArrowUp: (scroller) => scroller.scrollBy({ top: -LINE }),
  PageDown: (scroller) => turnPage(scroller, 1),
  PageUp: (scroller) => turnPage(scroller, -1),
  Home: (scroller) => scroller.scrollTo({ top: 0, behavior: "smooth" }),
  End: (scroller) => scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" }),
};

/** Zone qui défile au milieu de l'écran, si elle est dans une fenêtre ouverte. */
function findScroller() {
  let element = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  if (!element || element.closest(`${MAIN_SCREEN}, ${EDITORS}`)) return null;
  while (element && element !== document.body && element !== document.documentElement) {
    if (canScroll(element)) return element;
    element = element.parentElement;
  }
  return null;
}
const canScroll = (element) =>
  element.scrollHeight > element.clientHeight + 1 &&
  /auto|scroll/.test(getComputedStyle(element).overflowY);
