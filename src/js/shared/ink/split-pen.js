/**
 * Tracer un découpage au stylet dans une mesure, sans rien ouvrir : le trait devient la forme.
 * Griffonner sur un trait l'enlève, sur un accord l'efface.
 */
import { addStroke, readShape, recutBar } from "../music/drawn-splits.js";
import { eraseLines, isScribble, mergeBar } from "../music/erased-splits.js";
import { isLongLine } from "./cut-line.js";
import { eraseChords, findScribbledChords } from "./scribbled-chords.js";
import { createTracePath, listMoves, redrawTrace } from "./pen.js";

const SVG = "http://www.w3.org/2000/svg";
/** En dessous, le stylet touche la mesure sans rien tracer. */
const MIN_DISTANCE = 8;
/** Plus court, un trait que rien ne reconnaît était un toucher un peu glissé. */
const LONGEST_SLIP = 18;
/** Dans une petite case, en part de sa hauteur. */
const SLIP_SHARE = 0.4;
/** Un trait part souvent un peu au-dessus ou au-dessous de la case, ou d'une case voisine. */
const REACH = 40;
/** Bord d'une case : ce qui est dessous n'est pas toujours la case. */
const EDGE = 3;
const IGNORED_CLICK_DELAY = 400;
const TRACE_WIDTH = 3;
const BAR = ".grid-bar[data-bar]";
const CONTROLS = "input, textarea, select, button, a";
const LISTENING = { capture: true };

/**
 * `readBar(cell)` : `{ key, bar, isTriple, isCounterclockwise, isSlanted }`, ou `null` si on n'y dessine
 * pas ; `onSplit(cell, bar)` : la mesure découpée. `isWriting` : on écrit les accords dans la
 * case, seul un long trait découpe. Sert aux deux éditeurs de grille.
 */
export function watchSplitPen(container, { readBar, onSplit }) {
  let gesture = null;
  let endedAt = 0;
  /** Demi-traits de la dernière mesure dessinée : une croix se trace en deux fois. */
  let memory = null;

  container.addEventListener("pointerdown", start, LISTENING);
  container.addEventListener("pointermove", follow, LISTENING);
  container.addEventListener("pointerup", end, LISTENING);
  // L'iPad interrompt parfois le trait en route : ce qui est déjà tracé compte.
  container.addEventListener("pointercancel", end, LISTENING);
  container.addEventListener("touchstart", keepStroke, { ...LISTENING, passive: false });
  container.addEventListener("touchmove", keepPageStill, { ...LISTENING, passive: false });
  container.addEventListener("click", ignoreClick, LISTENING);

  function start({ target, button, pointerType, pointerId, clientX, clientY }) {
    // La paume posée sur l'écran ne doit pas arrêter le trait en cours.
    if (pointerType !== "pen") return;
    cancel();
    if (button > 0 || !target.closest) return;
    const cell = target.closest(BAR) || findNear(clientX, clientY);
    const read = cell && readBar(cell);
    if (!read) return;
    // Un titre ou un bouton juste au-dessus de la case : seul un vrai trait compte.
    const isOnControl = Boolean(target.closest(CONTROLS));
    const { isWriting = false } = read;
    gesture = { target, cell, pointerId, isOnControl, isWriting, points: [[clientX, clientY]] };
  }

  /** Sans cela, l'iPad attend de voir si c'est un défilement, un double toucher ou de l'écriture. */
  function keepStroke(event) {
    if (!gesture || gesture.isOnControl) return;
    if (event.changedTouches[0]?.touchType !== "stylus") return;
    event.preventDefault();
    gesture.isTapLost = true;
  }

  function follow(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { points, isWriting } = gesture;
    if (!isWriting && !gesture.path) {
      const [[x, y]] = points;
      if (Math.hypot(event.clientX - x, event.clientY - y) < MIN_DISTANCE) return;
      showTrace();
    }
    points.push(...listMoves(event).map(({ clientX, clientY }) => [clientX, clientY]));
    if (!isWriting) redrawTrace(gesture.path, { p: points, w: TRACE_WIDTH });
  }

  function showTrace() {
    // La grille peut se redessiner pendant le trait : la suite arrive quand même ici.
    try {
      container.setPointerCapture(gesture.pointerId);
    } catch {
      // Stylet déjà levé.
    }
    gesture.layer = document.createElementNS(SVG, "svg");
    gesture.layer.setAttribute("class", "split-trace");
    gesture.path = createTracePath({ p: gesture.points, w: TRACE_WIDTH });
    gesture.layer.append(gesture.path);
    document.body.append(gesture.layer);
  }

  function end(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { cell: startCell, target, points, isOnControl, isWriting, isTapLost } = gesture;
    cancel();
    if (isWriting) {
      cutWritten(startCell, points);
      return;
    }
    // Un trait très rapide n'a parfois qu'un départ et une arrivée.
    const isStopped = event.type === "pointercancel";
    if (!isStopped) points.push([event.clientX, event.clientY]);
    if (getReach(points) < MIN_DISTANCE) {
      if (isTapLost && !isStopped) touch(target, event);
      return;
    }
    if (!isOnControl) endedAt = Date.now();
    // Écrire dans un titre ne découpe pas la mesure d'en dessous.
    const cell = findMiddle(points) || (isOnControl ? null : startCell);
    const read = cell && readBar(cell);
    if (!read) return;
    const stroke = toCellUnits(points, cell);
    const slip = Math.min(LONGEST_SLIP, cell.clientHeight * SLIP_SHARE);
    const isTooShort = getReach(points) < slip && !isScribble(points);
    const isDone = isTooShort
      ? false
      : (isScribble(points) && erase(cell, read, points)) || split(cell, read, stroke);
    if (isDone) endedAt = Date.now();
    else if (!isOnControl && !isStopped && getReach(points) < slip) touch(target, event);
  }

  function cutWritten(startCell, points) {
    const cell = findMiddle(points) || startCell;
    const read = isLongLine(points, cell.clientHeight) && readBar(cell);
    if (read) split(cell, read, toCellUnits(points, cell));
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

  /** Case visible, juste au-dessus ou au-dessous de laquelle le stylet se pose. */
  function findNear(x, y) {
    return [...container.querySelectorAll(BAR)].find((cell) => {
      const { left, right, top, bottom } = cell.getBoundingClientRect();
      if (x <= left || x >= right || y <= top - REACH || y >= bottom + REACH) return false;
      const inside = Math.max(top + EDGE, Math.min(bottom - EDGE, y));
      return document.elementFromPoint(x, inside)?.closest(BAR) === cell;
    });
  }

  /** L'accord visé, sinon le trait, sinon les accords recouverts ; `false` si rien n'est rayé. */
  function erase(cell, read, points) {
    const { bar } = read;
    const { parts, isAimed } = findScribbledChords(cell, bar, points);
    const shape = isAimed ? null : eraseLines(bar, toCellUnits(points, cell), read);
    if (!shape && !parts.length) return false;
    memory = null;
    onSplit(cell, shape ? mergeBar(bar, shape) : eraseChords(bar, parts));
    return true;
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
    // Jamais sous le doigt : la page doit toujours pouvoir défiler.
    const isPen = event.changedTouches[0]?.touchType === "stylus";
    if (gesture && isPen && !gesture.isWriting) event.preventDefault();
  }

  /** Le toucher simulé (`touch`) passe toujours. */
  function ignoreClick(event) {
    if (event.isTrusted && Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
  }
}

/** Distance la plus grande depuis le départ. */
const getReach = (points) => {
  const [[x, y]] = points;
  return Math.max(...points.map(([otherX, otherY]) => Math.hypot(otherX - x, otherY - y)));
};

/** Le stylet a touché, ou glissé à peine : comme un toucher du doigt, une fois le geste fini. */
function touch(target, { clientX, clientY }) {
  setTimeout(() => {
    const { activeElement: field } = document;
    if (field?.matches("input, textarea")) field.blur();
    const touched = target.isConnected ? target : document.elementFromPoint(clientX, clientY);
    touched?.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX, clientY }));
  });
}

/** De -1 à 1 dans la case, le haut vers 1. */
function toCellUnits(points, cell) {
  const { left, top, width, height } = cell.getBoundingClientRect();
  return points.map(([x, y]) => [((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2]);
}
