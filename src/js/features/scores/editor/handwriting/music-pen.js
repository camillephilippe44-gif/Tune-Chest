/**
 * Écrire la musique au stylet : les traits s'accumulent, puis une petite pause les met au propre d'un
 * coup, pour que rien ne bouge pendant qu'on écrit. Griffonner efface. Le doigt garde ses gestes.
 */
import { isScribble } from "../../../../shared/music/erased-splits.js";
import { createInkTrace } from "../../../../shared/ink/ink-trace.js";
import { getBox } from "../../../../shared/ink/chord-reader/clouds.js";
import { listMoves, notePen } from "../../../../shared/ink/pen.js";
import { correctNotes } from "./correct-notes.js";
import { readMusic } from "./read-music.js";
import {
  findStaff,
  getHeadBox,
  listBars,
  listPlaces,
  listSights,
  listStaves,
  toPitch,
} from "./staves.js";
import { eraseMusic, writeMusic } from "./write-music.js";

const PAUSE = 1300;
const UNCLEAR_DELAY = 1200;
const CLICK_DELAY = 500;
/** Un griffonnage est plus large qu'un rond noirci, en interlignes. */
const SCRIBBLE_SIZE = 1.9;
const SLIP = 0.3;
const LISTENING = { capture: true, passive: false };
const MOUSE_EVENTS = ["mousedown", "mouseup", "click"];

/** Rend `{ stop, finish }` ; `finish` met au propre ce qui attend. */
export function watchMusicPen(session, area, say) {
  const { paper, frame } = area;
  const listeners = new AbortController();
  let stroke = null;
  let strokes = [];
  let ink = null;
  let staff = null;
  let timer = 0;
  let endedAt = 0;
  const listen = (type, listener) =>
    frame.addEventListener(type, listener, { ...LISTENING, signal: listeners.signal });

  listen("pointerdown", start);
  listen("pointermove", follow);
  listen("pointerup", end);
  listen("pointercancel", end);
  listen("touchstart", keepPen);
  listen("touchmove", keepPen);
  for (const type of MOUSE_EVENTS) listen(type, ignoreMouse);
  return {
    finish,
    stop() {
      finish();
      listeners.abort();
    },
  };

  function start(event) {
    if (event.pointerType === "touch") {
      // La partition va peut-être défiler : l'encre ne suivrait pas.
      if (!stroke) finish();
      return;
    }
    if (event.button !== 0 || !paper.contains(event.target)) return;
    event.stopPropagation();
    notePen(event);
    clearTimeout(timer);
    ink ??= createInkTrace();
    const points = [[event.clientX, event.clientY]];
    stroke = { id: event.pointerId, points, redraw: ink.addStroke(points) };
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
    const { points } = stroke;
    stroke = null;
    endedAt = Date.now();
    const box = getBox([points]);
    if (!strokes.length) staff = findStaff(listStaves(paper), (box.top + box.bottom) / 2);
    if (!staff) return;
    if (erase(points, box)) return;
    strokes.push(points);
    timer = setTimeout(finish, PAUSE);
  }

  function erase(points, box) {
    const { gap } = staff;
    if (!isScribble(points) || Math.max(box.width, box.height) < gap * SCRIBBLE_SIZE) return false;
    // Une note faite d'un seul geste, tout contre une autre, ne l'efface pas.
    if (box.width < gap * SCRIBBLE_SIZE && read([points]).items.length) return false;
    const isUnder = (shape) =>
      shape &&
      isWithin((shape.left + shape.right) / 2, box.left, box.right, gap * SLIP) &&
      isWithin((shape.top + shape.bottom) / 2, box.top, box.bottom, gap * SLIP);
    const kept = strokes.filter((other) => !isUnder(getBox([other])));
    const isPending = kept.length < strokes.length;
    const { score } = session;
    const notes = score.notes.filter((note) => isUnder(getHeadBox(note)));
    const bars = listBars(score).filter(({ box: bar }) => isUnder(bar));
    if (!isPending && !notes.length && !bars.length) return false;
    strokes = kept;
    finish();
    if (!isPending) session.apply(eraseMusic(session.score, notes, bars));
    return true;
  }

  /** Les traits, mesurés en interlignes de la portée. */
  function read(traces) {
    const { top, gap } = staff;
    return readMusic(traces.map((points) => points.map(([x, y]) => [x / gap, (y - top) / gap])));
  }

  function finish() {
    clearTimeout(timer);
    const written = strokes;
    const trace = ink;
    strokes = [];
    ink = null;
    if (!written.length || !staff) {
      trace?.remove();
      return;
    }
    const { gap } = staff;
    const { score } = session;
    const music = read(written);
    const named = { ...music, items: music.items.map((item) => nameHeads(score, item)) };
    const { items, changes, unread } = correctNotes(score, named, listSights(score, staff));
    if (!items.length && !changes.length) {
      trace.markUnclear();
      setTimeout(trace.remove, UNCLEAR_DELAY);
      say("Pas compris : écris un rond, puis sa queue.", true);
      return;
    }
    trace.remove();
    const placed = items.map((item) => ({ ...item, x: item.x * gap }));
    session.apply(writeMusic(score, placed, listPlaces(score, staff), changes));
    if (unread) say("Un signe n’a pas été compris : regarde ce qui est écrit.", true);
  }

  /** Sans cela, l'iPad attend de voir si c'est un défilement. */
  function keepPen(event) {
    if (event.changedTouches[0]?.touchType !== "stylus" || !paper.contains(event.target)) return;
    event.stopPropagation();
    event.preventDefault();
  }

  /** Écrire ne choisit pas la note d'en dessous. */
  function ignoreMouse(event) {
    if (!stroke && Date.now() - endedAt > CLICK_DELAY) return;
    if (paper.contains(event.target)) event.stopPropagation();
  }
}

/** Hauteur des ronds en numéros de note, du grave à l'aigu, avec leurs altérations. */
function nameHeads(score, item) {
  if (!item.heads) return item;
  const heads = item.heads
    .map((y, index) => ({ pitch: toPitch(score, y), sign: item.accidentals?.[index] }))
    .filter(({ pitch }, index, all) => all.findIndex((head) => head.pitch === pitch) === index)
    .sort((a, b) => a.pitch - b.pitch);
  return {
    ...item,
    pitches: heads.map(({ pitch }) => pitch),
    signs: heads.map(({ sign }) => sign),
  };
}

const isWithin = (value, start, end, slip) => value >= start - slip && value <= end + slip;
