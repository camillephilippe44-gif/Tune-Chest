/**
 * Gestes du Live. Glisser de côté change de titre, et de haut en bas ne fait que défiler : le
 * navigateur s'en charge. Ici : toucher, et rester appuyé.
 */
const HOLD_MS = 700;
/** Au-delà, le doigt glisse : ce n'est plus un appui. */
const STILL_PX = 12;

/** `onHold()`, `onTouch(event)`. */
export function listenToGestures(element, { onHold, onTouch }) {
  let start = null;
  let holding = 0;
  let hasHeld = false;
  const release = () => clearTimeout(holding);

  element.addEventListener("pointerdown", ({ clientX, clientY, isPrimary }) => {
    release();
    hasHeld = false;
    if (!isPrimary) return;
    start = { x: clientX, y: clientY };
    holding = setTimeout(() => {
      hasHeld = true;
      onHold();
    }, HOLD_MS);
  });
  element.addEventListener("pointermove", ({ clientX, clientY }) => {
    if (start && Math.hypot(clientX - start.x, clientY - start.y) > STILL_PX) release();
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    element.addEventListener(name, release);
  }
  element.addEventListener("contextmenu", (event) => event.preventDefault());
  element.addEventListener("click", (event) => {
    if (!hasHeld) onTouch(event);
    hasHeld = false;
  });
  return { stop: release };
}
