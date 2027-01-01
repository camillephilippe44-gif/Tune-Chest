/**
 * Écrire les notes au stylet : chaque trait est une note, mise au propre dès que le stylet se lève. Une
 * pause les fait entrer dans la partition, pour que rien ne bouge pendant qu'on écrit. Griffonner
 * efface. Le doigt fait défiler, sauf pendant l'écriture : c'est alors la main posée.
 */
import { createInkTrace } from "../../../../shared/ink/ink-trace.js";
import { getBox } from "../../../../shared/ink/chord-reader/clouds.js";
import { listMoves, notePen } from "../../../../shared/ink/pen.js";
import { isScribble } from "../../../../shared/music/erased-splits.js";
import { correctHeads } from "./correct-heads.js";
import { drawHead } from "./drawn-heads.js";
import { readHead } from "./read-head.js";
import {
  findStaff,
  getHeadBox,
  listBars,
  listPlaces,
  listSights,
  listStaves,
  toPitch,
} from "./staves.js";
import { writeMusic } from "./write-music.js";

const PAUSE = 1500;
const UNCLEAR_DELAY = 900;
const CLICK_DELAY = 500;
const FILLED = [1, 4];
const HOLLOW = [1, 2];
/** En interlignes : un griffonnage est plus large qu'une note, même écrite en grand. */
const SCRIBBLE_SIZE = 1.9;
const SCRIBBLE_RATIO = 1.4;
const LARGEST_HEAD = 2.2;
const SLIP = 0.3;
/** Un trait aussi près d'une note à peine écrite la complète : on la noircit. */
const SAME_HEAD = { x: 0.8, y: 0.9 };
/** Écart entre deux portées, pour ranger leurs notes dans l'ordre de lecture. */
const NEXT_STAFF = 1e6;
const LISTENING = { capture: true, passive: false };
const MOUSE_EVENTS = ["mousedown", "mouseup", "click"];

/** Rend `{ stop, finish }` ; `finish` écrit ce qui attend. */
export function watchNotePen(session, { paper, frame }, say) {
  const listeners = new AbortController();
  /** Notes au propre qui attendent : `{ strokes, head, line, staff, drawing }`. */
  let heads = [];
  let stroke = null;
  let timer = 0;
  let endedAt = 0;
  let usualSize = 0;
  const listen = (target, type, listener) =>
    target.addEventListener(type, listener, { ...LISTENING, signal: listeners.signal });

  listen(frame, "pointerdown", start);
  listen(frame, "pointermove", follow);
  listen(frame, "pointerup", end);
  listen(frame, "pointercancel", end);
  listen(frame, "touchstart", keepStill);
  listen(frame, "touchmove", keepStill);
  for (const type of MOUSE_EVENTS) listen(frame, type, ignoreMouse);
  // Les notes qui attendent ne suivraient pas la partition.
  listen(window, "scroll", finish);
  return {
    finish,
    stop() {
      finish();
      listeners.abort();
    },
  };

  function start(event) {
    if (event.pointerType === "touch") {
      if (isWriting()) event.stopPropagation();
      return;
    }
    if (event.button !== 0) return;
    event.stopPropagation();
    notePen(event);
    clearTimeout(timer);
    stroke?.ink.remove();
    const points = [[event.clientX, event.clientY]];
    const ink = createInkTrace();
    stroke = { id: event.pointerId, points, ink, redraw: ink.addStroke(points) };
    try {
      frame.setPointerCapture(event.pointerId);
    } catch {
      // Stylet déjà levé.
    }
  }

  function follow(event) {
    if (event.pointerId !== stroke?.id) return;
    event.stopPropagation();
    stroke.points.push(...listMoves(event).map(({ clientX, clientY }) => [clientX, clientY]));
    stroke.redraw();
  }

  function end(event) {
    if (event.pointerId !== stroke?.id) return;
    event.stopPropagation();
    const { points, ink } = stroke;
    stroke = null;
    endedAt = Date.now();
    timer = setTimeout(finish, PAUSE);
    const isRead = readStroke(points);
    if (isRead) {
      ink.remove();
      return;
    }
    ink.markUnclear();
    setTimeout(ink.remove, UNCLEAR_DELAY);
    say("Pas compris : pour l’instant, écris seulement les notes, vides ou noircies.", true);
  }

  /** Complète, efface ou écrit une note ; `false` : pas compris. */
  function readStroke(points) {
    const box = getBox([points]);
    const staves = listStaves(paper);
    const staff = findStaff(staves, (box.top + box.bottom) / 2);
    if (!staff) return false;
    const near = heads.find((written) => isSameHead(written, box));
    if (near && write([...near.strokes, points], near)) return true;
    if (isScribble(points) && erase(box, staff)) return true;
    return write([points], { staff, line: staves.indexOf(staff) }, near);
  }

  /** `former` : note à peine écrite que celle-ci remplace. */
  function write(strokes, place, former = place) {
    const { staff, line } = place;
    const { top, gap } = staff;
    const measured = strokes.map((points) => points.map(([x, y]) => [x / gap, (y - top) / gap]));
    const head = readHead(measured);
    if (!head) return false;
    usualSize = Math.min(head.size, LARGEST_HEAD);
    remove(former);
    const shown = { ...head, x: head.x * gap, y: Math.round(head.y * 2) / 2 };
    heads.push({ strokes, head, line, staff, drawing: drawHead(shown, staff) });
    return true;
  }

  function remove(head) {
    if (!heads.includes(head)) return;
    head.drawing.remove();
    heads = heads.filter((other) => other !== head);
  }

  /** Efface ce que le griffonnage recouvre ; `false` : rien dessous, ou trop petit. */
  function erase(box, { gap }) {
    const size = Math.max(SCRIBBLE_SIZE, usualSize * SCRIBBLE_RATIO);
    if (Math.max(box.width, box.height) < gap * size) return false;
    const isUnder = (shape) =>
      shape &&
      isWithin((shape.left + shape.right) / 2, box.left, box.right, gap * SLIP) &&
      isWithin((shape.top + shape.bottom) / 2, box.top, box.bottom, gap * SLIP);
    const pending = heads.filter(({ strokes }) => isUnder(getBox(strokes)));
    if (pending.length) {
      pending.forEach(remove);
      return true;
    }
    const { score } = session;
    const notes = score.notes.filter((note) => isUnder(getHeadBox(note)));
    const bars = listBars(score).filter(({ box: bar }) => isUnder(bar));
    if (!notes.length && !bars.length) return false;
    commit(notes.length ? notes.map(eraseNote) : bars.map(eraseBar));
    return true;
  }

  /** Notes qui attendent : nouvelles (`items`) ou écrites sur une autre (`changes`). */
  function placeHeads(score) {
    const lines = new Map(heads.map(({ line, staff }) => [line, staff]));
    const result = { items: [], changes: [], places: [] };
    listStaves(paper).forEach((staff, line) => {
      const shift = (place) => ({ ...place, x: line * NEXT_STAFF + place.x });
      result.places.push(...listPlaces(score, staff).map(shift));
      if (!lines.has(line)) return;
      const own = heads.filter((written) => written.line === line);
      const named = own.map(({ head: { x, y, isFilled } }) => ({
        x,
        pitches: [toPitch(score, y)],
        length: isFilled ? FILLED : HOLLOW,
        isFilled,
      }));
      named.sort((a, b) => a.x - b.x);
      const { items, changes } = correctHeads(score, named, listSights(score, staff));
      result.items.push(...items.map((item) => shift({ ...item, x: item.x * staff.gap })));
      result.changes.push(...changes);
    });
    return result;
  }

  function finish() {
    clearTimeout(timer);
    if (heads.length) commit([]);
  }

  /** Écrit ce qui attend et enlève ce qui est griffonné, d'un seul coup : un seul « Annuler ». */
  function commit(erased) {
    const { score } = session;
    const { items, places, changes } = placeHeads(score);
    for (const { drawing } of heads) drawing.remove();
    heads = [];
    const kept = changes.filter(({ start }) => erased.every((edit) => edit.start !== start));
    session.apply(writeMusic(score, items, places, [...kept, ...erased]));
  }

  function isWriting() {
    return Boolean(stroke || heads.length) || Date.now() - endedAt < PAUSE;
  }

  /** Stylet : sans cela, l'iPad attend de voir s'il défile. Main posée : rien ne doit bouger. */
  function keepStill(event) {
    const isPen = [...event.changedTouches].some(({ touchType }) => touchType === "stylus");
    if (!isPen && !isWriting()) return;
    event.stopPropagation();
    if (event.cancelable) event.preventDefault();
  }

  /** Écrire ne choisit pas la note d'en dessous. */
  function ignoreMouse(event) {
    if (stroke || Date.now() - endedAt <= CLICK_DELAY) event.stopPropagation();
  }
}

/** Le trait tombe-t-il sur cette note à peine écrite, sans la déborder ? */
function isSameHead({ strokes, staff: { gap } }, box) {
  const head = getBox(strokes);
  const across = Math.abs(box.left + box.right - head.left - head.right) / 2;
  const down = Math.abs(box.top + box.bottom - head.top - head.bottom) / 2;
  const isOver = across <= gap * SAME_HEAD.x && down <= gap * SAME_HEAD.y;
  const room = gap * SLIP * 2;
  return isOver && box.width <= head.width + room && box.height <= head.height + room;
}

const eraseNote = ({ textStart: start, textEnd: end, length }) => ({
  ...{ start, end, text: "" },
  gained: -length,
  isErased: true,
});
const eraseBar = ({ start, position }) => ({
  ...{ start, end: position, text: " " },
  gained: 0,
  isErased: true,
});
const isWithin = (value, start, end, slip) => value >= start - slip && value <= end + slip;
