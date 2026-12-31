/**
 * Écrire des accords au stylet dans les cases, à la volée. L'appli suit elle-même les traits :
 * changer de place lit tout de suite l'accord d'avant, et rester dans la même laisse le temps de
 * lever le stylet. Un long trait coupe la mesure, un griffonnage efface. Sert aux deux éditeurs de
 * grille.
 */
import { isScribble } from "../music/erased-splits.js";
import { createBarCutter, isCuttingCorner } from "./bar-cutter.js";
import { getBox } from "./chord-reader/clouds.js";
import { createInkTrace } from "./ink-trace.js";
import { isLongLine, isShortLine, isTallerThan, isTouching } from "./long-line.js";
import { listMoves } from "./pen.js";
import { findScribbledBars } from "./scribbled-bars.js";

const BAR = ".grid-bar[data-bar]";
const CONTROLS = "input, textarea, select, button, a, summary";
const LISTENING = { capture: true };
/** On reste dans la même place : attente après le dernier trait. */
const PAUSE = 850;
/** Un trait seul : le temps de finir une lettre, ou une croix. */
const LINE_PAUSE = 600;
/** Un « 7 » ajouté un peu tard complète l'accord qu'on vient de lire. */
const LATE = 2500;
const UNCLEAR_DELAY = 900;
const IGNORED_CLICK_DELAY = 400;
/** En dessous, le stylet a touché sans écrire. */
const MIN_DISTANCE = 4;
/** Aucune lettre ne change autant de sens. */
const SURE_TURNS = 5;
/** On part parfois un peu au-dessus ou au-dessous de la case. */
const REACH = 24;
/** Un accord peut déborder sur la place d'à côté : l'écart reste petit, en part de sa hauteur. */
const TOUCHING = 0.12;
const LATE_START = 0.4;
/** Dernière barre d'un « E » écrit lentement : bien plus basse que la lettre, et sur elle. */
const LATE_BAR = 0.45;

/**
 * `isActive()` : on écrit les accords. `findPlace(cell, point)` : `{ key, isSingle, cut }`, la place
 * touchée ; `cut` : la mesure, pour bar-cutter.js. `read(strokes, place)` rend les accords, ou `[]`.
 * `onWrite` reçoit la place et ses accords ; `onCut`, la place et la mesure coupée ;
 * `onClear`, les cases rayées ensemble. Rend `finish()`, qui lit ce qui attend encore.
 */
export function watchChordPen(container, { isActive, findPlace, read, onWrite, onCut, onClear }) {
  let stroke = null;
  /** Accord en cours : `{ place, height, bounds, strokes, ink, timer }`, puis `readAt` une fois lu. */
  let writing = null;
  let endedAt = 0;
  let cutPlace = null;
  const cutter = createBarCutter((_, bar) => onCut(cutPlace, bar));

  container.addEventListener("pointerdown", start, LISTENING);
  container.addEventListener("pointermove", follow, LISTENING);
  container.addEventListener("pointerup", end, LISTENING);
  container.addEventListener("pointercancel", end, LISTENING);
  container.addEventListener("touchstart", keepPen, { ...LISTENING, passive: false });
  container.addEventListener("touchmove", keepPen, { ...LISTENING, passive: false });
  container.addEventListener("click", ignoreClick, LISTENING);
  return finish;

  function start(event) {
    const { target, pointerType, pointerId, button, clientX, clientY } = event;
    if (!isActive()) return;
    const isControl = Boolean(target.closest(CONTROLS));
    if (pointerType === "touch") {
      // La paume posée pendant qu'on écrit ne compte pas.
      if (!stroke) finish();
      return;
    }
    const cell = !isControl && button === 0 && findCell(clientX, clientY);
    if (!cell) {
      finish();
      return;
    }
    clearTimeout(writing?.timer);
    stroke = { pointerId, points: [[clientX, clientY]], cell };
    capture(pointerId);
  }

  /** La case peut être redessinée pendant le trait : la suite arrive quand même ici. */
  function capture(pointerId) {
    try {
      container.setPointerCapture(pointerId);
    } catch {
      // Stylet déjà levé.
    }
  }

  function follow(event) {
    if (event.pointerId !== stroke?.pointerId) return;
    const { points } = stroke;
    points.push(...listMoves(event).map(({ clientX, clientY }) => [clientX, clientY]));
    if (!stroke.redraw && getReach(points) < MIN_DISTANCE) return;
    stroke.ink ??= createInkTrace();
    stroke.redraw ??= stroke.ink.addStroke(points);
    stroke.redraw();
  }

  function end(event) {
    if (event.pointerId !== stroke?.pointerId) return;
    const { points, cell, ink } = stroke;
    stroke = null;
    if (event.type === "pointerup") points.push([event.clientX, event.clientY]);
    ink?.remove();
    const isTap = getReach(points) < MIN_DISTANCE;
    if (isTap && (!writing || writing.readAt)) return;
    endedAt = Date.now();
    addStroke(points, cell);
  }

  function addStroke(points, startCell) {
    if (findScribbledBars(container, points).length) {
      finish();
      writing = null;
      onClear(findScribbledBars(container, points));
      return;
    }
    const found = locate([points], startCell);
    if (!found) return;
    if (!canContinue(found.place, points)) {
      finish();
      // La mesure vient peut-être d'être coupée : la place n'est plus la même.
      const { cell, place } = locate([points], startCell) || found;
      if (isErasing(points, place) && erase(cell, place, points)) return;
      const bounds = cell.getBoundingClientRect();
      writing = { place, bounds, height: bounds.height, strokes: [], ink: createInkTrace() };
    } else if (writing.readAt) {
      Object.assign(writing, { readAt: 0, ink: createInkTrace() });
      for (const known of writing.strokes) writing.ink.addStroke(known);
    }
    const { strokes, ink } = writing;
    strokes.push(points);
    ink.addStroke(points);
    clearTimeout(writing.timer);
    writing.timer = setTimeout(finish, hasOnlyLines() ? LINE_PAUSE : PAUSE);
  }

  /** Case et place au milieu de ces traits. */
  function locate(strokes, startCell) {
    const { left, right, top, bottom } = getBox(strokes);
    const [clientX, clientY] = [(left + right) / 2, (top + bottom) / 2];
    const cell = findCell(clientX, clientY) || (startCell?.isConnected ? startCell : null);
    return cell && { cell, place: findPlace(cell, { clientX, clientY }) };
  }

  function isLine(points) {
    return isLongLine(points, writing.height) || isAngle(points);
  }

  function isAngle(points) {
    return isCuttingCorner(points, writing.bounds, writing.place.cut);
  }

  function hasOnlyLines() {
    return writing.strokes.every(isLine);
  }

  /** Vrai si ce trait fait partie de l'accord en cours. */
  function canContinue({ key }, points) {
    if (!writing) return false;
    const { place, strokes, readAt, height } = writing;
    if (!readAt && hasOnlyLines()) return isTouching(points, strokes, height);
    if (isLine(points) && isTallerThan(points, strokes)) return false;
    const box = getBox([points]);
    const written = getBox(strokes);
    const isSame = place.key === key;
    if (readAt) {
      const isAfter = box.left > written.left + written.width * LATE_START;
      const isBar =
        box.height < written.height * LATE_BAR &&
        box.right > written.left &&
        box.top < written.bottom + written.height * TOUCHING &&
        box.bottom > written.top - written.height * TOUCHING;
      return isSame && (isAfter || isBar) && Date.now() - readAt < LATE;
    }
    if (isSame) return true;
    const gap = Math.max(box.left - written.right, written.left - box.right);
    const isLevel = box.top < written.bottom && box.bottom > written.top;
    return isLevel && gap < written.height * TOUCHING;
  }

  /** « B », « E » ou « m » d'un seul trait changent aussi de sens : ce sont des lettres. */
  function isErasing(points, place) {
    if (isScribble(points, SURE_TURNS)) return true;
    return isScribble(points) && !read([points], place).length;
  }

  function erase(cell, place, points) {
    cutPlace = place;
    if (!cutter.erase(cell, place.cut, points)) return false;
    writing = null;
    return true;
  }

  /** Coupe la mesure sous ce trait, telle qu'elle est maintenant. */
  function cut(line) {
    const found = locate([line]);
    if (!found) return false;
    cutPlace = found.place;
    return cutter.split(found.cell, found.place.cut, line);
  }

  /** Lit ce qui est en cours, s'il y a quelque chose : un découpage, ou un accord. */
  function finish() {
    if (!writing || writing.readAt) return;
    const { strokes, ink, timer, height } = writing;
    clearTimeout(timer);
    if (strokes.every((points) => isShortLine(points, height) || isAngle(points))) {
      writing = null;
      const cuts = strokes.map(cut);
      if (cuts.includes(true)) ink.remove();
      else showUnclear(ink);
      return;
    }
    const [first, ...others] = strokes;
    const isCut = isLine(first) && isTallerThan(first, others);
    // Écrit tout contre le trait qui vient de couper la mesure.
    if (isCut && !readAll(strokes).length && readAll(others).length && cut(first)) {
      writing.strokes = others;
    }
    writeChords();
  }

  function readAll(strokes) {
    const found = locate(strokes);
    return found ? read(strokes, found.place) : [];
  }

  function writeChords() {
    const { strokes, ink } = writing;
    // La barre d'une lettre peut commencer dans la place d'à côté.
    if (isLine(strokes[0])) writing.place = locate(strokes)?.place || writing.place;
    writing.readAt = Date.now();
    const chords = read(strokes, writing.place);
    if (chords.length) {
      ink.remove();
      onWrite(writing.place, chords);
      return;
    }
    writing = null;
    showUnclear(ink);
  }

  function showUnclear(ink) {
    ink.markUnclear();
    setTimeout(ink.remove, UNCLEAR_DELAY);
  }

  /** Case sous ce point, ou juste au-dessus ou au-dessous. */
  function findCell(x, y) {
    for (const shift of [0, REACH, -REACH]) {
      const cell = document.elementFromPoint(x, y + shift)?.closest(BAR);
      if (container.contains(cell)) return cell;
    }
    return null;
  }

  /** Sans cela, l'iPad attend de voir si c'est un défilement ou un double toucher. */
  function keepPen(event) {
    const isPen = event.changedTouches[0]?.touchType === "stylus";
    if (stroke && isPen && event.type === "touchmove") event.preventDefault();
    else if (stroke && isPen && !event.target.closest(CONTROLS)) event.preventDefault();
  }

  /** Écrire ne choisit pas la mesure. */
  function ignoreClick(event) {
    if (event.isTrusted && Date.now() - endedAt < IGNORED_CLICK_DELAY) event.stopPropagation();
  }
}

/** Distance la plus grande depuis le départ. */
function getReach([[x, y], ...others]) {
  return Math.max(0, ...others.map(([otherX, otherY]) => Math.hypot(otherX - x, otherY - y)));
}
