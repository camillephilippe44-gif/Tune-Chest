/**
 * Changer l'ordre d'une liste de cartes : on glisse la poignée, ou on appuie un moment sur la carte.
 * Au clavier, ↑ et ↓ sur la poignée. Les cartes sont dans le même parent et ont la même classe.
 * Dans une fenêtre, c'est elle qui défile près des bords ; sinon, la page.
 */
import { updateCssVariables } from "./dom.js";
import { last } from "./lists.js";

const LONG_PRESS = 350;
/** Un doigt qui bouge avant la fin de l'appui long fait défiler la page. */
const MOVE_TOLERANCE = 8;
const EDGE = 110;
const SCROLL_STEP = 9;
const SCROLL_DELAY = 16;
const IGNORED_CLICK_DELAY = 350;
const CONTROLS = "button, input, textarea, select, label, a";

function getVisibleArea(scroller) {
  if (scroller === document.scrollingElement) return { top: 0, bottom: window.innerHeight };
  return scroller.getBoundingClientRect();
}

/** `onMove(from, to)` : positions parmi les cartes. */
export function watchDragOrder(card, { handle, selector, onMove }) {
  let drag = null;
  let endedAt = 0;
  const getScroller = () => card.closest(".sheet") || document.scrollingElement;
  const listCards = () => [...card.parentElement.querySelectorAll(`:scope > ${selector}`)];

  handle.addEventListener("keydown", (event) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const cards = listCards();
    const from = cards.indexOf(card);
    if (cards[from + step]) onMove(from, from + step);
  });
  card.addEventListener("pointerdown", (event) => {
    if (drag || event.button > 0) return;
    const isHandle = handle.contains(event.target);
    if (!isHandle && event.target.closest(CONTROLS)) return;
    const { clientX: x, clientY: y, pointerId } = event;
    const scroller = getScroller();
    const startScroll = scroller.scrollTop;
    drag = { startX: x, startY: y, y, pointerId, scroller, startScroll, isMoving: false };
    if (isHandle) begin();
    else drag.press = setTimeout(begin, LONG_PRESS);
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
  });
  // Le toucher qui termine un déplacement n'ouvre rien.
  card.addEventListener(
    "click",
    (event) => {
      if (Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
    },
    true,
  );
  // Sans cela, la page défilerait sous le doigt pendant le déplacement.
  card.addEventListener("touchmove", (event) => drag?.isMoving && event.preventDefault(), {
    passive: false,
  });
  card.addEventListener("contextmenu", (event) => drag && event.preventDefault());

  function begin() {
    drag.isMoving = true;
    drag.timer = setInterval(scrollNearEdges, SCROLL_DELAY);
    card.classList.add("is-dragged");
    navigator.vibrate?.(10);
  }

  function follow({ clientX, clientY, pointerId }) {
    if (pointerId !== drag.pointerId) return;
    drag.y = clientY;
    if (drag.isMoving) place();
    else if (Math.hypot(clientX - drag.startX, clientY - drag.startY) > MOVE_TOLERANCE) cancel();
  }

  function scrollNearEdges() {
    const { scroller, y } = drag;
    const { top, bottom } = getVisibleArea(scroller);
    const edge = Math.min(EDGE, (bottom - top) / 4);
    if (y < top + edge) scroller.scrollBy(0, -SCROLL_STEP);
    else if (y > bottom - edge && isLastCardBelow(bottom - edge)) scroller.scrollBy(0, SCROLL_STEP);
    else return;
    place();
  }

  /** Sans cela, la carte tenue en bas agrandirait la page, qui défilerait sans fin. */
  function isLastCardBelow(limit) {
    const lastCard = last(listCards().filter((other) => other !== card));
    return Boolean(lastCard) && lastCard.getBoundingClientRect().bottom > limit;
  }

  function place() {
    updateCssVariables(card, {
      "--drag-y": `${drag.y - drag.startY + drag.scroller.scrollTop - drag.startScroll}px`,
    });
    const others = listCards().filter((other) => other !== card);
    const next = others.findIndex((other) => {
      const { top, height } = other.getBoundingClientRect();
      return drag.y < top + height / 2;
    });
    drag.to = next < 0 ? others.length : next;
    others.forEach((other, index) => {
      other.classList.toggle("is-drop-before", index === next);
      other.classList.toggle("is-drop-after", next < 0 && index === others.length - 1);
    });
  }

  function drop() {
    const { to } = drag;
    const from = listCards().indexOf(card);
    cancel();
    if (to !== undefined && from >= 0 && to !== from) onMove(from, to);
  }

  function cancel() {
    if (drag.isMoving) endedAt = Date.now();
    clearTimeout(drag.press);
    clearInterval(drag.timer);
    drag = null;
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerup", drop);
    window.removeEventListener("pointercancel", cancel);
    card.classList.remove("is-dragged");
    updateCssVariables(card, { "--drag-y": "0px" });
    for (const other of card.parentElement?.children || []) {
      other.classList.remove("is-drop-before", "is-drop-after");
    }
  }
}
