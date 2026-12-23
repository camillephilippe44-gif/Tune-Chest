/** Appui long (doigt ou souris) et clic droit. */

const MOVE_TOLERANCE = 10;
/** Durée pendant laquelle le clic qui suit un appui long est ignoré. */
const CLICK_DELAY = 900;

const pressedAt = new WeakMap();

/**
 * Appelle `onLongPress(target)` après `delay` ms d'appui sur un élément qui répond à `selector`.
 */
export function watchLongPress(root, { selector, delay }, onLongPress) {
  let press = null;
  const cancel = () => {
    clearTimeout(press?.timer);
    press = null;
  };
  const fire = (target) => {
    cancel();
    pressedAt.set(target, Date.now());
    onLongPress(target);
  };

  root.addEventListener("pointerdown", (event) => {
    const target = event.target.closest(selector);
    if (!target) return;
    cancel();
    press = { x: event.clientX, y: event.clientY, timer: setTimeout(() => fire(target), delay) };
  });
  root.addEventListener("pointermove", (event) => {
    if (!press) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_TOLERANCE) cancel();
  });
  root.addEventListener("pointerup", cancel);
  root.addEventListener("pointercancel", cancel);
  root.addEventListener("contextmenu", (event) => {
    const target = event.target.closest(selector);
    if (!target) return;
    event.preventDefault();
    if (!wasLongPressed(target)) fire(target);
  });
}

/** Vrai si le clic reçu n'est que la fin d'un appui long. */
export const wasLongPressed = (target) => Date.now() - (pressedAt.get(target) ?? 0) < CLICK_DELAY;
