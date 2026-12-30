/**
 * Gestes du Live. Glisser de côté fait défiler les pages : le navigateur s'en charge. Ici : glisser
 * plus loin que le bout d'une page, toucher, et rester appuyé.
 */
const HOLD_MS = 700;
/** Au-delà, le doigt glisse : ce n'est plus un appui. */
const STILL_PX = 12;
const PULL_PX = 60;
const EDGE_PX = 4;

/** Page suivante (1), précédente (-1), ou aucune (0) ; le second : `readEdges`, au début du geste. */
export function readPull({ x, y }, { isAtTop, isAtBottom }) {
  if (Math.abs(y) < PULL_PX || Math.abs(y) < Math.abs(x) * 1.5) return 0;
  if (y < 0) return isAtBottom ? 1 : 0;
  return isAtTop ? -1 : 0;
}

export const readEdges = ({ scrollTop, clientHeight, scrollHeight }) => ({
  isAtTop: scrollTop <= EDGE_PX,
  isAtBottom: scrollHeight - clientHeight - scrollTop <= EDGE_PX,
});

/** `getPage` rend la page à l'écran ; `onPull(direction)`, `onHold()`, `onTouch(event)`. */
export function listenToGestures(element, { getPage, onPull, onHold, onTouch }) {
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
  listenToPull(element, getPage, onPull);
  return { stop: release };
}

/** Les évènements « touch » continuent pendant que la page défile, pas les « pointer ». */
function listenToPull(element, getPage, onPull) {
  let first = null;
  element.addEventListener(
    "touchstart",
    ({ touches }) => {
      const [{ clientX, clientY }] = touches;
      first = touches.length === 1 && { x: clientX, y: clientY, edges: readEdges(getPage()) };
    },
    { passive: true },
  );
  element.addEventListener("touchend", ({ changedTouches }) => {
    if (!first) return;
    const [{ clientX, clientY }] = changedTouches;
    const direction = readPull({ x: clientX - first.x, y: clientY - first.y }, first.edges);
    first = null;
    if (direction) onPull(direction);
  });
  element.addEventListener("touchcancel", () => (first = null));
}
