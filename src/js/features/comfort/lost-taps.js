/**
 * iPhone : juste après un changement d'écran, Safari oublie parfois de transformer un appui en clic.
 * Si aucun clic n'arrive, on le refait.
 */

const MAX_TAP_MS = 600;
const MAX_TAP_MOVE = 10;
const CLICK_DELAY_MS = 380;
/** Ces éléments ont leurs propres gestes. */
const EXCLUDED =
  "input, textarea, select, label, [contenteditable], .score-editor svg, .editor-paper";

let tap = null;
let lastClick = 0;
let lastScroll = 0;

export function replayLostTaps() {
  const listen = (name, listener) => document.addEventListener(name, listener, true);
  addEventListener("scroll", () => (lastScroll = Date.now()), { passive: true, capture: true });
  listen("click", () => (lastClick = Date.now()));
  listen("pointercancel", () => (tap = null));
  listen("pointerdown", startTap);
  listen("pointerup", endTap);
}

function startTap({ pointerType, isPrimary, clientX: x, clientY: y, target }) {
  const isTap = pointerType === "touch" && isPrimary;
  tap = isTap ? { x, y, target, time: Date.now() } : null;
}

function endTap({ pointerType, clientX: x, clientY: y }) {
  const current = tap;
  tap = null;
  if (!current || pointerType !== "touch") return;
  const isLong = Date.now() - current.time > MAX_TAP_MS;
  const hasMoved = Math.hypot(x - current.x, y - current.y) > MAX_TAP_MOVE;
  if (isLong || hasMoved || !current.target.isConnected) return;
  if (current.target.closest?.(EXCLUDED)) return;
  setTimeout(() => click(current, x, y), CLICK_DELAY_MS);
}

function click({ target, time }, clientX, clientY) {
  if (lastClick >= time || lastScroll >= time || !target.isConnected) return;
  lastClick = Date.now();
  if (typeof target.click === "function") target.click();
  // Un dessin SVG n'a pas de méthode `click`.
  else {
    target.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, clientX, clientY }),
    );
  }
}
