/**
 * Poser les notes au stylet : il vise la hauteur, la durée est choisie au-dessus de la portée ou
 * calculée (Auto).
 * La note suit le stylet et se pose quand il se lève ; une pause la fait entrer dans la partition,
 * pour que rien ne bouge pendant qu'on écrit. Un trait qui traverse la portée fait une barre,
 * griffonner efface. Le doigt fait défiler, sauf pendant l'écriture : c'est alors la main posée.
 */
import { createInkTrace } from "../../../../shared/ink/ink-trace.js";
import { getBox } from "../../../../shared/ink/chord-reader/clouds.js";
import { listMoves, notePen } from "../../../../shared/ink/pen.js";
import { changeBar, correctWritten, getWrittenPitch, reopenLastBar } from "./correct-written.js";
import { createAutoRhythm } from "./auto-rhythm.js";
import { drawNote, MIDDLE_LINE } from "./drawn-notes.js";
import { getOrder, isTripletFull, locate, toItems } from "./pending-notes.js";
import { findBarLine, findScribbled, findTarget, getMiddle, isOnStaff } from "./pen-targets.js";
import { findCrossing, getStrokeKind } from "./stroke-kind.js";
import { findStaff, getHeadBox, listBars, listPlaces, listStaves, toPitch } from "./staves.js";
import { eraseBar, eraseNote, writeMusic } from "./write-music.js";

const PAUSE = 1300;
const CLICK_DELAY = 500;
const LISTENING = { capture: true, passive: false };
const CONTROLS = "button, a, input, select, .pen-choices";
const MOUSE_EVENTS = ["mousedown", "mouseup", "click"];

const snap = (value) => Math.round(value * 2) / 2;

/** Rend `{ stop, finish }` ; `finish` écrit ce qui attend. `choices` : voir `pen-choices.js`. */
export function watchNotePen(session, { paper, frame }, { choices, say }) {
  const listeners = new AbortController();
  const rhythm = createAutoRhythm();
  /** Notes posées qui attendent : voir `pending-notes.js`, avec `y`, `staff` et `drawing`. */
  let pending = [];
  let group = null; // Triolet commencé.
  let stroke = null;
  let timer = 0;
  let endedAt = 0;
  const listen = (target, type, listener) =>
    target.addEventListener(type, listener, { ...LISTENING, signal: listeners.signal });

  listen(frame, "pointerdown", start);
  listen(frame, "pointermove", follow);
  listen(frame, "pointerup", end);
  listen(frame, "pointercancel", cancel);
  listen(frame, "touchstart", keepStill);
  listen(frame, "touchmove", keepStill);
  for (const type of MOUSE_EVENTS) listen(frame, type, ignoreMouse);
  // Les notes qui attendent ne suivraient pas la partition.
  listen(window, "scroll", finish);
  return {
    finish,
    stop() {
      cancelStroke();
      finish();
      listeners.abort();
    },
  };

  function start(event) {
    if (event.pointerType === "touch") {
      if (isWriting()) event.stopPropagation();
      return;
    }
    if (event.button !== 0 || event.target.closest(CONTROLS)) return;
    event.stopPropagation();
    notePen(event);
    clearTimeout(timer);
    cancelStroke();
    const { clientX: x, clientY: y } = event;
    const staves = listStaves(paper);
    const staff = findStaff(staves, y);
    if (!staff) return;
    const line = staves.indexOf(staff);
    const isOnPaper = paper.parentElement.contains(event.target);
    stroke = {
      id: event.pointerId,
      points: [[x, y]],
      staves,
      staff,
      line,
      kind: "note",
      isOnPaper,
    };
    const aimed = { x, y: (y - staff.top) / staff.gap, staff, line };
    stroke.target = findTarget(session.score, pending, aimed);
    showStroke();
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
    showStroke();
  }

  function end(event) {
    if (event.pointerId !== stroke?.id) return;
    event.stopPropagation();
    const ended = stroke;
    ended.note = readNote(ended);
    cancelStroke();
    endedAt = Date.now();
    if (ended.kind === "scribble") erase(getBox([ended.points]), ended.staff);
    else if (choices.state.isRepeat) repeatBar(ended);
    else if (ended.kind === "bar") putBar(ended);
    else if (ended.isOnPaper) putNote(ended);
    wait();
  }

  function cancel(event) {
    if (event.pointerId !== stroke?.id) return;
    cancelStroke();
    wait();
  }

  function cancelStroke() {
    stroke?.drawing?.remove();
    stroke?.ink?.remove();
    stroke = null;
  }

  /** Un triolet commencé attend ses trois notes. */
  function wait() {
    clearTimeout(timer);
    timer = setTimeout(() => (group && choices.state.isTriplet ? wait() : finish()), PAUSE);
  }

  /** Montre ce que fera le stylet s'il se lève maintenant. */
  function showStroke() {
    const { points, staves, staff, target } = stroke;
    const box = getBox([points]);
    // Un grand trait peut partir loin de sa portée : son milieu la désigne.
    const crossed = findStaff(staves, (box.top + box.bottom) / 2);
    if (stroke.kind !== "scribble") stroke.kind = getStrokeKind(points, box, crossed, target || {});
    stroke.drawing?.remove();
    stroke.drawing = null;
    if (stroke.kind === "scribble") {
      stroke.ink ??= createInkTrace();
      stroke.redraw ??= stroke.ink.addStroke(points);
      stroke.redraw();
    } else if (stroke.kind === "bar") {
      stroke.bar = { kind: "bar", x: findCrossing(points, crossed), staff: crossed };
      stroke.drawing = drawNote(stroke.bar, crossed);
    } else if (stroke.isOnPaper && !choices.state.isRepeat) {
      stroke.drawing = drawNote(readNote(stroke), staff, { isAimed: true });
    }
  }

  /** Ce que vise le stylet : sa place, sa hauteur, sa durée. */
  function readNote({ points, staff, line, target }) {
    const [x, penY] = points[points.length - 1];
    const aimed = (penY - staff.top) / staff.gap;
    const y = target?.isHeld ? target.y + snap(aimed - target.from) : snap(aimed);
    const { accidental, isRest, isTriplet } = choices.state;
    return {
      kind: isRest ? "rest" : "note",
      x: target?.posed?.x ?? target?.written?.x ?? x,
      y: isRest ? MIDDLE_LINE : y,
      pitch: toPitch(session.score, y),
      length: choices.readLength(),
      isFree: choices.isFree(),
      ...{ accidental, isTriplet, staff, line },
    };
  }

  function putNote({ note, target }) {
    if (target?.written) correct(target.written.index, note);
    else if (target?.posed) change(target.posed, note, target);
    else {
      if (choices.state.isTriplet) group ??= {};
      add({ ...note, group });
      if (group && isTripletFull(pending, group)) group = null;
      choices.clearSigns({ isInTriplet: Boolean(group) });
    }
  }

  function add(note) {
    pending.push({ ...note, drawing: drawNote(note, note.staff) });
  }
  function remove(note) {
    note.drawing.remove();
    pending = pending.filter((other) => other !== note);
  }

  /** Note posée mais pas encore entrée : glissée, elle garde sa durée. */
  function change(posed, note, target) {
    const isMoved = target.isHeld && note.y !== posed.y;
    // En Auto, toucher une note sans rien choisir la laisse comme elle est.
    const isKept = isMoved || (note.isFree && !note.accidental && note.kind === "note");
    const { length, accidental, kind, isFree } = isKept ? posed : note;
    remove(posed);
    const { isTriplet } = posed;
    const { y, pitch } = note;
    add({ ...posed, ...{ y, pitch, length, accidental, kind, isTriplet, isFree } });
    if (!isMoved) choices.clearSigns({ isInTriplet: Boolean(group) });
  }

  function correct(written, { pitch, length, isFree }) {
    const { notes } = session.score;
    const place = getHeadBox(notes[written]);
    const line = listStaves(paper).findIndex((staff) => isOnStaff(place, staff));
    const order = getOrder({ line, x: getMiddle(place) });
    const before = pending.filter((note) => note.kind !== "bar" && getOrder(note) < order).length;
    const steps = pitch - (getWrittenPitch(session.score, written) ?? pitch);
    const choice = { ...choices.state, length, isFree };
    finish();
    const index = written + before;
    const { score } = session;
    const result = correctWritten(score, index, { choice, steps, pitch });
    const isLengthChosen = !steps && !isFree && !choice.accidental;
    const balances = rhythm.followCorrection(score, index, { isLengthChosen });
    if (result?.abc != null && choice.isAuto) {
      result.followUps = [...(result.followUps || []), ...balances];
    }
    session.apply(result, { isSilent: true });
    rhythm.remember(session.score);
    choices.clearSigns();
  }

  function putBar({ bar, staves }) {
    const { x, staff } = bar;
    const isKnown = listBars(session.score).some(
      ({ box }) => isOnStaff(box, staff) && Math.abs(getMiddle(box) - x) <= staff.gap,
    );
    if (!isKnown) add({ ...bar, line: staves.indexOf(staff) });
  }

  function repeatBar({ points: [[x]], staff }) {
    const bar = findBarLine(session.score, { x, staff });
    if (!bar) {
      say("Reprise : touche une barre de mesure déjà écrite.", true);
      return;
    }
    commit([changeBar(session.score, bar)]);
    choices.clearSigns();
  }

  /** Efface ce que le griffonnage recouvre : d'abord les notes, sinon les barres. */
  function erase(box, staff) {
    const { posed, notes, bars } = findScribbled(session.score, pending, box, staff);
    posed.forEach(remove);
    if (group && !pending.some((note) => note.group === group)) group = null;
    if (notes.length) {
      commit(
        notes.map((index) => eraseNote(session.score.notes[index])),
        notes,
      );
    } else if (bars.length && !posed.length) commit(bars.map(eraseBar));
  }

  function finish() {
    clearTimeout(timer);
    if (pending.length) commit([]);
  }

  /**
   * Écrit ce qui attend, avec ces changements, d'un seul coup : un seul « Annuler ». `erased` :
   * numéros des notes effacées.
   */
  function commit(changes, erased = []) {
    const { score } = session;
    const places = listStaves(paper).flatMap((staff, line) =>
      listPlaces(score, staff).map((place) => ({ ...place, x: getOrder({ line, x: place.x }) })),
    );
    const items = toItems(pending);
    for (const { drawing } of pending) drawing.remove();
    pending = [];
    if (group) choices.clearSigns();
    group = null;
    const result = writeMusic(score, items, places, changes);
    const balances = rhythm.followWriting(score, locate(items, places), erased);
    if (choices.state.isAuto) result.followUps = [...(result.followUps || []), ...balances];
    const isManual = changes.length && !choices.state.isAuto;
    session.apply(isManual ? reopenLastBar(score, result) : result);
    rhythm.remember(session.score);
  }

  function isWriting() {
    return Boolean(stroke || pending.length) || Date.now() - endedAt < PAUSE;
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
    if (event.target.closest(CONTROLS)) return;
    if (stroke || Date.now() - endedAt <= CLICK_DELAY) event.stopPropagation();
  }
}
