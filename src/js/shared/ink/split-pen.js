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
/** Plus court, un trait que rien ne reconnaît était un toucher un peu glissé. */
const LONGEST_SLIP = 18;
/** Un trait part souvent un peu au-dessus ou au-dessous de la case, ou d'une case voisine. */
const REACH = 16;
const IGNORED_CLICK_DELAY = 400;
const TRACE_WIDTH = 3;
const BAR = ".grid-bar[data-bar]";
const CONTROLS = "input, textarea, select, button, a";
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
    if (pointerType !== "pen" || button > 0 || !target.closest || target.closest(CONTROLS)) return;
    const cell = target.closest(BAR) || findNear(clientX, clientY);
    if (!cell || !readBar(cell)) return;
    gesture = { target, cell, pointerId, points: [[clientX, clientY]] };
  }

  function follow(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { points } = gesture;
    if (!gesture.path) {
      const [[x, y]] = points;
      if (Math.hypot(event.clientX - x, event.clientY - y) < MIN_DISTANCE) return;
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
    const { cell: startCell, target, points, path } = gesture;
    cancel();
    if (!path) return;
    endedAt = Date.now();
    points.push([event.clientX, event.clientY]);
    const cell = findMiddle(points) || startCell;
    const read = readBar(cell);
    if (!read) return;
    const stroke = toCellUnits(points, cell);
    if (isScribble(points)) erase(cell, read, stroke);
    else if (!split(cell, read, stroke) && isSlip(points)) touch(target, event);
  }

  /** On déborde en traçant : la mesure est celle du milieu du trait. */
  function findMiddle(points) {
    const middle = [0, 1].map((axis) => {
      const values = points.map((point) => point[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const cell = document.elementFromPoint(...middle)?.closest(BAR);
    return container.contains(cell) ? cell : null;
  }

  /** Case juste au-dessus ou au-dessous de laquelle le stylet se pose. */
  function findNear(x, y) {
    return [...container.querySelectorAll(BAR)].find((cell) => {
      const { left, right, top, bottom } = cell.getBoundingClientRect();
      return x > left && x < right && y > top - REACH && y < bottom + REACH;
    });
  }

  function erase(cell, read, stroke) {
    const shape = eraseLines(read.bar, stroke, read);
    if (!shape) return;
    memory = null;
    onSplit(cell, mergeBar(read.bar, shape));
  }

  /** Rend `false` si le trait ne ressemble à aucun découpage. */
  function split(cell, { key, bar, isTriple, isCounterclockwise, isSlanted }, stroke) {
    const isSame = memory?.key === key && memory.shape === readShape(bar, isTriple);
    const drawn = isSame ? memory.rays : null;
    const added = addStroke(bar, stroke, { isTriple, isCounterclockwise, isSlanted, drawn });
    if (!added) return false;
    const shape = added.shape || readShape(bar, isTriple);
    memory = { key, shape, rays: added.rays };
    if (added.shape) onSplit(cell, recutBar(bar, shape, isTriple));
    return true;
  }

  function cancel() {
    gesture?.layer?.remove();
    gesture = null;
  }

  function keepPageStill(event) {
    if (gesture) event.preventDefault();
  }

  /** Le toucher simulé (`touch`) passe toujours. */
  function ignoreClick(event) {
    if (event.isTrusted && Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
  }
}

const isSlip = (points) => {
  const [[x, y]] = points;
  return points.every(([otherX, otherY]) => Math.hypot(otherX - x, otherY - y) < LONGEST_SLIP);
};

/** Le stylet a glissé un peu en touchant : comme un toucher du doigt. */
const touch = (target, { clientX, clientY }) =>
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX, clientY }));

/** De -1 à 1 dans la case, le haut vers 1. */
function toCellUnits(points, cell) {
  const { left, top, width, height } = cell.getBoundingClientRect();
  return points.map(([x, y]) => [((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2]);
}
