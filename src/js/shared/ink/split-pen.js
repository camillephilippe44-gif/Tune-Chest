/**
 * Tracer un découpage au stylet dans une mesure, sans rien ouvrir : le trait devient la forme.
 * Griffonner sur un trait l'enlève.
 */
import { addStroke, readShape, recutBar } from "../music/drawn-splits.js";
import { eraseLines, isScribble, mergeBar } from "../music/erased-splits.js";
import { createTracePath, listMoves, redrawTrace } from "./pen.js";

const SVG = "http://www.w3.org/2000/svg";
/** En dessous, le stylet touche la mesure sans rien tracer. */
const MIN_DISTANCE = 8;
/** Posé sans bouger, le stylet choisit plusieurs mesures. */
const HOLD_DELAY = 280;
const IGNORED_CLICK_DELAY = 400;
const TRACE_WIDTH = 3;
const BAR = ".grid-bar[data-bar]";
const LISTENING = { capture: true };

/**
 * `readBar(cell)` : `{ key, bar, isTriple, isCounterclockwise, isSlanted }`, ou `null` si on n'y dessine
 * pas ; `onSplit(cell, bar)` : la mesure découpée. Sert aux deux éditeurs de grille.
 */
export function watchSplitPen(container, { readBar, onSplit }) {
  let gesture = null;
  let endedAt = 0;
  /** Demi-traits de la dernière mesure dessinée : une croix se trace en deux fois. */
  let memory = null;

  container.addEventListener("pointerdown", start, LISTENING);
  container.addEventListener("pointermove", follow, LISTENING);
  container.addEventListener("pointerup", end, LISTENING);
  container.addEventListener("pointercancel", cancel, LISTENING);
  container.addEventListener("touchmove", keepPageStill, { ...LISTENING, passive: false });
  container.addEventListener("click", ignoreClick, LISTENING);

  function start({ target, button, pointerType, pointerId, clientX, clientY }) {
    cancel();
    const cell = target.closest?.(BAR);
    if (pointerType !== "pen" || button > 0 || !cell || target.closest("input")) return;
    const read = readBar(cell);
    if (!read) return;
    const points = [[clientX, clientY]];
    gesture = { cell, read, pointerId, points };
    gesture.startedAt = Date.now();
  }

  function follow(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { points } = gesture;
    if (!gesture.path) {
      const [[x, y]] = points;
      const isHeld = Date.now() - gesture.startedAt > HOLD_DELAY;
      if (Math.hypot(event.clientX - x, event.clientY - y) < MIN_DISTANCE) return;
      if (isHeld) {
        cancel();
        return;
      }
      showTrace();
    }
    points.push(...listMoves(event).map(({ clientX, clientY }) => [clientX, clientY]));
    redrawTrace(gesture.path, { p: points, w: TRACE_WIDTH });
  }

  function showTrace() {
    gesture.layer = document.createElementNS(SVG, "svg");
    gesture.layer.setAttribute("class", "split-trace");
    gesture.path = createTracePath({ p: gesture.points, w: TRACE_WIDTH });
    gesture.layer.append(gesture.path);
    document.body.append(gesture.layer);
  }

  function end(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { cell, read, points, path } = gesture;
    cancel();
    if (!path) return;
    endedAt = Date.now();
    points.push([event.clientX, event.clientY]);
    if (isScribble(points)) erase(points, cell);
    else split(cell, read, toCellUnits(points, cell));
  }

  /** On griffonne en débordant : la mesure rayée est celle du milieu du griffonnage. */
  function erase(points, startCell) {
    const middle = [0, 1].map((axis) => {
      const values = points.map((point) => point[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const cell = document.elementFromPoint(...middle)?.closest(BAR) || startCell;
    const read = container.contains(cell) && readBar(cell);
    const shape = read && eraseLines(read.bar, toCellUnits(points, cell), read);
    if (!shape) return;
    memory = null;
    onSplit(cell, mergeBar(read.bar, shape));
  }

  function split(cell, { key, bar, isTriple, isCounterclockwise, isSlanted }, stroke) {
    const isSame = memory?.key === key && memory.shape === readShape(bar, isTriple);
    const drawn = isSame ? memory.rays : null;
    const added = addStroke(bar, stroke, { isTriple, isCounterclockwise, isSlanted, drawn });
    if (!added) return;
    const shape = added.shape || readShape(bar, isTriple);
    memory = { key, shape, rays: added.rays };
    if (added.shape) onSplit(cell, recutBar(bar, shape, isTriple));
  }

  function cancel() {
    gesture?.layer?.remove();
    gesture = null;
  }

  function keepPageStill(event) {
    if (gesture) event.preventDefault();
  }

  function ignoreClick(event) {
    if (Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
  }
}

/** De -1 à 1 dans la case, le haut vers 1. */
function toCellUnits(points, cell) {
  const { left, top, width, height } = cell.getBoundingClientRect();
  return points.map(([x, y]) => [((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2]);
}
