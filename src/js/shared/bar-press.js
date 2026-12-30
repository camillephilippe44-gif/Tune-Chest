/**
 * Choisir plusieurs mesures d'une grille : un appui long, puis glisser ou toucher d'autres mesures.
 * Avec une souris, glisser suffit. Avant l'appui long, la page défile normalement.
 */
const TOUCH_DELAY = 300;
const MOUSE_DELAY = 500;
/** Le stylet se pose un instant avant de tracer un découpage : il doit rester plus longtemps. */
const PEN_DELAY = 700;
const DELAYS = { mouse: MOUSE_DELAY, pen: PEN_DELAY };
const PEN_TOLERANCE = 6;
const FINGER_TOLERANCE = 10;
/** Le clic qui suit un glisser ne choisit rien. */
const IGNORED_CLICK_DELAY = 400;
const BAR = ".grid-bar[data-bar]";

/**
 * `canPress` reçoit l'événement et dit si on choisit des mesures ici ; `onChoose` reçoit la première et
 * la dernière case, puis vrai après un appui long, et ne redessine rien ; `onEnd` : le doigt est levé.
 */
export function watchBarPress(container, { canPress, onChoose, onEnd }) {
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
    const bar = element?.closest?.(BAR);
    return bar && container.contains(bar) ? bar : null;
  };

  function start(event) {
    const { target, button, clientX: x, clientY: y, pointerType, pointerId } = event;
    // La paume, pendant qu'on écrit au stylet.
    if (drag?.pointerType === "pen" && pointerType === "touch") return;
    if (drag) cancel();
    const first = findBar(target);
    if (!first || button > 0 || !canPress(event)) return;
    const isMouse = pointerType === "mouse";
    drag = { first, last: first, x, y, pointerType, pointerId, isReady: isMouse, isPressed: false };
    drag.timer = setTimeout(press, DELAYS[pointerType] || TOUCH_DELAY);
  }

  function press() {
    Object.assign(drag, { isReady: true, isPressed: true });
    choose(drag.last);
    navigator.vibrate?.(8);
  }

  function follow({ clientX, clientY, pointerId }) {
    if (pointerId !== drag?.pointerId || !drag) return;
    if (!drag.isReady) {
      const tolerance = drag.pointerType === "pen" ? PEN_TOLERANCE : FINGER_TOLERANCE;
      if (Math.hypot(clientX - drag.x, clientY - drag.y) > tolerance) cancel();
      return;
    }
    const bar = findBar(document.elementFromPoint(clientX, clientY));
    if (!bar || bar === drag.last) return;
    drag.isMoving = true;
    choose(bar);
  }

  function choose(bar) {
    drag.last = bar;
    onChoose(drag.first, bar, drag.isPressed);
  }

  function end({ pointerId }) {
    if (pointerId !== drag?.pointerId || !drag) return;
    const { isMoving, isPressed } = drag;
    cancel();
    if (!isMoving && !isPressed) return;
    endedAt = Date.now();
    onEnd();
  }

  function cancel() {
    clearTimeout(drag.timer);
    drag = null;
  }
}
