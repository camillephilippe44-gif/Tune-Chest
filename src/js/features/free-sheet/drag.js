/**
 * Glisser une poignée : de haut en bas pour changer l'ordre des éléments, de côté pour décaler
 * une suite de moins de 4 mesures.
 */
import { updateCssVariables } from "../../shared/dom.js";
import { getMaxOffset, moveElement } from "./elements.js";

/** En dessous, c'est un simple toucher. */
const MIN_DISTANCE = 8;
/** Près des bords, la page défile toute seule. */
const EDGE = 50;
const SCROLL_STEP = 9;
const SCROLL_DELAY = 16;
/** Le toucher qui suit un glisser ne choisit rien. */
const IGNORED_CLICK_DELAY = 350;

export function watchHandles(root, editor) {
  let drag = null;
  let endedAt = 0;
  const getBody = () => root.querySelector(".free-scroller");

  root.addEventListener("pointerdown", start);
  root.addEventListener("pointermove", follow);
  root.addEventListener("pointerup", () => end(true));
  root.addEventListener("pointercancel", () => end(false));
  root.addEventListener(
    "click",
    (event) => {
      if (Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
    },
    true,
  );

  function start(event) {
    const handle = editor.state.isEditing && event.target.closest("button.free-handle");
    if (!handle || event.button > 0) return;
    const item = handle.closest(".free-item");
    const element = editor.findElement(item.dataset.element);
    if (!element) return;
    const { clientX: x, clientY: y, pointerId } = event;
    drag = {
      id: element.id,
      item,
      startX: x,
      startY: y,
      x,
      y,
      startScroll: getBody().scrollTop,
      startOffset: element.of || 0,
      offset: element.of || 0,
      maxOffset: getMaxOffset(element),
      barWidth: item.querySelector(".grid-bar")?.offsetWidth || 1,
      position: 0,
      isMoving: false,
    };
    try {
      handle.setPointerCapture(pointerId);
    } catch {
      // Le doigt est déjà levé.
    }
  }

  function follow({ clientX, clientY }) {
    if (!drag) return;
    Object.assign(drag, { x: clientX, y: clientY });
    if (!drag.isMoving) {
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < MIN_DISTANCE) return;
      drag.isMoving = true;
      drag.item.classList.add("is-dragged");
      drag.timer = setInterval(scrollNearEdges, SCROLL_DELAY);
    }
    place();
  }

  function scrollNearEdges() {
    const body = getBody();
    const { top, bottom } = body.getBoundingClientRect();
    if (drag.y < top + EDGE) body.scrollTop -= SCROLL_STEP;
    else if (drag.y > bottom - EDGE) body.scrollTop += SCROLL_STEP;
    else return;
    place();
  }

  function place() {
    const { item, startX, startY, startScroll, startOffset, maxOffset, barWidth } = drag;
    const bars = Math.round((drag.x - startX) / barWidth);
    drag.offset = Math.max(0, Math.min(maxOffset, startOffset + bars));
    updateCssVariables(item, {
      "--drag-x": `${maxOffset ? (drag.offset - startOffset) * barWidth : 0}px`,
      "--drag-y": `${drag.y - startY + getBody().scrollTop - startScroll}px`,
    });
    const others = [...root.querySelectorAll(".free-item")].filter((other) => other !== item);
    const next = others.findIndex((other) => {
      const { top, height } = other.getBoundingClientRect();
      return drag.y < top + height / 2;
    });
    drag.position = next < 0 ? others.length : next;
    others.forEach((other, index) => {
      other.classList.toggle("is-drop-before", index === next);
      other.classList.toggle("is-drop-after", next < 0 && index === others.length - 1);
    });
  }

  function end(isKept) {
    if (!drag) return;
    const { id, isMoving, position, offset, timer } = drag;
    drag = null;
    clearInterval(timer);
    if (!isMoving) return;
    endedAt = Date.now();
    if (isKept) {
      moveElement(editor.getElements(), id, position, offset);
      editor.record();
    }
    editor.redraw();
  }
}
