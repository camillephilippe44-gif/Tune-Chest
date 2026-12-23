/**
 * Glisser pour choisir plusieurs mesures. Souris : tout de suite ; doigt et stylet : après un appui
 * bref, pour que la page défile normalement.
 */
import { selectBar, selectRange } from "../model/selection.js";

const PRESS_DELAY = 300;
const PEN_TOLERANCE = 6;
const FINGER_TOLERANCE = 10;
/** Le clic qui suit un glisser ne choisit rien. */
const IGNORED_CLICK_DELAY = 400;

export function watchDragSelection(container, editor, markSelected) {
  const { selection } = editor;
  let drag = null;
  let endedAt = 0;

  container.addEventListener("pointerdown", start);
  container.addEventListener("pointermove", follow);
  container.addEventListener("pointerup", end);
  container.addEventListener("pointercancel", end);
  container.addEventListener("pointerleave", end);
  container.addEventListener(
    "touchmove",
    (event) => {
      if (drag?.isReady) event.preventDefault();
    },
    { passive: false },
  );
  container.addEventListener(
    "click",
    (event) => {
      if (Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopImmediatePropagation();
    },
    true,
  );
  container.addEventListener("contextmenu", (event) => {
    if (drag?.isReady) event.preventDefault();
  });

  const findBar = (element) => {
    const bar = element?.closest?.(".grid-bar[data-bar]");
    return bar && container.contains(bar) ? Number(bar.dataset.bar) : null;
  };

  function start({ target, button, clientX: x, clientY: y, pointerType }) {
    const first = findBar(target);
    if (first === null || button > 0 || target.closest("input")) return;
    const isMouse = pointerType === "mouse";
    drag = { first, last: first, x, y, pointerType, isReady: isMouse, isPressed: false };
    if (isMouse) return;
    drag.timer = setTimeout(() => {
      drag.isReady = true;
      drag.isPressed = true;
      choose(first);
      navigator.vibrate?.(8);
    }, PRESS_DELAY);
  }

  function follow({ clientX, clientY }) {
    if (!drag) return;
    if (!drag.isReady) {
      const tolerance = drag.pointerType === "pen" ? PEN_TOLERANCE : FINGER_TOLERANCE;
      if (Math.hypot(clientX - drag.x, clientY - drag.y) > tolerance) cancel();
      return;
    }
    const bar = findBar(document.elementFromPoint(clientX, clientY));
    if (bar === null || bar === drag.last) return;
    drag.last = bar;
    drag.isMoving = true;
    choose(bar);
  }

  function choose(bar) {
    editor.isFollowing = false;
    if (bar === drag.first) selectBar(selection, bar);
    else selectRange(selection, drag.first, bar);
    markSelected();
  }

  function end() {
    if (!drag) return;
    const { isMoving, isPressed } = drag;
    cancel();
    if (!isMoving && !isPressed) return;
    endedAt = Date.now();
    editor.redraw();
  }

  function cancel() {
    clearTimeout(drag.timer);
    drag = null;
  }
}
