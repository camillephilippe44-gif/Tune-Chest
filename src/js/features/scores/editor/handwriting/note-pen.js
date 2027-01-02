/**
 * Poser les notes au stylet, dans des mesures déjà là : il vise la hauteur, la durée est une croche
 * ou celle choisie au-dessus de la portée.
 * La note suit le stylet et se pose quand il se lève ; une pause la fait entrer dans la partition,
 * pour que rien ne bouge pendant qu'on écrit. Toucher une note la choisit, la glisser la déplace,
 * griffonner efface. Le doigt fait défiler, sauf pendant l'écriture : c'est alors la main posée.
 */
import { createInkTrace } from "../../../../shared/ink/ink-trace.js";
import { getBox } from "../../../../shared/ink/chord-reader/clouds.js";
import { listMoves, notePen } from "../../../../shared/ink/pen.js";
import { getSelectedIndex } from "../abc/score.js";
import { moveNote } from "../operations/pitch.js";
import { changeBar, deleteBlankMeasure } from "./bar-lines.js";
import { changeChosen } from "./change-chosen.js";
import { drawNote, MIDDLE_LINE } from "./drawn-notes.js";
import { findMeasure, isBlank } from "./measures.js";
import { getOrder, isTripletFull, toItems } from "./pending-notes.js";
import { findBarLine, findScribbled, findTarget, getMiddle } from "./pen-targets.js";
import { getStrokeKind } from "./stroke-kind.js";
import { findStaff, listPlaces, listStaves, toPitch } from "./staves.js";
import { completeMeasures, writeNotes } from "./write-notes.js";

const PAUSE = 1300;
const CLICK_DELAY = 500;
const LISTENING = { capture: true, passive: false };
const CONTROLS = "button, a, input, select, .pen-choices, .score-overview";
const MOUSE_EVENTS = ["mousedown", "mouseup", "click"];

const snap = (value) => Math.round(value * 2) / 2;

/** Rend `{ stop, finish, takeBack, change }`. `choices` : voir `pen-choices.js`. */
export function watchNotePen(session, { paper, frame }, { choices, say }) {
  const listeners = new AbortController();
  /** Notes posées qui attendent : voir `pending-notes.js`, avec `y`, `staff` et `drawing`. */
  let pending = [];
  /** Mesures commencées, à compléter quand on passe à la suite. */
  const begun = new Set();
  let group = null; // Triolet commencé.
  let stroke = null;
  let timer = 0;
  let endedAt = 0;
  const options = { ...LISTENING, signal: listeners.signal };
  const listen = (target, type, listener) => target.addEventListener(type, listener, options);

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
    change,
    takeBack,
    stop() {
      if (listeners.signal.aborted) return;
      cancelStroke();
      finish();
      completeBegun();
      listeners.abort();
    },
  };

  function start(event) {
    if (event.target.closest(CONTROLS)) return;
    if (event.pointerType === "touch") {
      if (isWriting()) event.stopPropagation();
      return;
    }
    if (event.button !== 0) return;
    event.stopPropagation();
    notePen(event);
    clearTimeout(timer);
    cancelStroke();
    if (!paper.parentElement.contains(event.target)) return;
    const { clientX: x, clientY: y } = event;
    const staves = listStaves(paper);
    const staff = findStaff(staves, y);
    if (!staff) return;
    const line = staves.indexOf(staff);
    stroke = { id: event.pointerId, points: [[x, y]], staff, line, kind: "note" };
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
    const note = readNote(ended);
    cancelStroke();
    endedAt = Date.now();
    if (ended.kind === "scribble") erase(getBox([ended.points]), ended);
    else if (choices.state.isRepeat) repeatBar(ended);
    else if (ended.target) touch(ended.target, note);
    else putNote(note);
    if (pending.length) wait();
  }

  function cancel(event) {
    if (event.pointerId !== stroke?.id) return;
    cancelStroke();
    wait();
  }

  function cancelStroke() {
    for (const shape of [stroke?.drawing, stroke?.ink]) shape?.remove();
    stroke = null;
  }

  /** Un triolet commencé attend ses trois notes. */
  function wait() {
    clearTimeout(timer);
    timer = setTimeout(() => (group ? wait() : finish()), PAUSE);
  }

  /** Montre ce que fera le stylet s'il se lève maintenant. */
  function showStroke() {
    const { points, staff } = stroke;
    if (stroke.kind !== "scribble") stroke.kind = getStrokeKind(points, getBox([points]), staff);
    stroke.drawing?.remove();
    stroke.drawing = null;
    if (stroke.kind === "scribble") {
      stroke.ink ??= createInkTrace();
      stroke.redraw ??= stroke.ink.addStroke(points);
      stroke.redraw();
    } else if (!choices.state.isRepeat) {
      stroke.drawing = drawNote(readNote(stroke), staff, { isAimed: true });
    }
  }

  /** Ce que vise le stylet : sa place, sa hauteur, sa durée. */
  function readNote({ points, staff, line, target }) {
    const [x, penY] = points[points.length - 1];
    const aimed = (penY - staff.top) / staff.gap;
    const y = target?.isHeld ? target.y + snap(aimed - target.from) : snap(aimed);
    const next = target?.posed || choices.readNext();
    const { isRest } = next;
    return {
      ...{ ...next, staff, line },
      x: target?.posed?.x ?? target?.written?.x ?? x,
      y: isRest ? MIDDLE_LINE : y,
      pitch: toPitch(session.score, y),
    };
  }

  function putNote(note) {
    if (note.isTriplet) group ??= {};
    add({ ...note, group });
    if (group && isTripletFull(pending, group)) group = null;
    choices.clear({ isInTriplet: Boolean(group) });
    if (session.score.selection) session.hold(null);
  }
  function add(note) {
    pending.push({ ...note, drawing: drawNote(note, note.staff) });
  }
  function remove(note) {
    note.drawing.remove();
    pending = pending.filter((other) => other !== note);
  }

  /** Note touchée : elle est choisie. Glissée, elle change de hauteur. */
  function touch({ posed, written, y }, note) {
    const isMoved = y != null && note.y !== y;
    const picks = choices.listPicks();
    if (posed) {
      remove(posed);
      const placed = isMoved ? { ...posed, y: note.y, pitch: note.pitch } : posed;
      add(placed);
      commit({ chosen: pending[pending.length - 1] });
    } else {
      const { index } = written;
      const isAgain = index === getSelectedIndex(session.score) && !isMoved && !picks.length;
      if (pending.length) commit({ chosenIndex: index });
      else session.hold(isAgain ? null : session.score.notes[index]);
      if (isMoved) session.apply(moveNote(session.score, Math.round((y - note.y) * 2)));
    }
    if (picks.length) change(picks);
    choices.clear();
  }

  /** Change la note choisie ; rend faux s'il n'y en a pas. */
  function change(picks) {
    const { score } = session;
    const index = getSelectedIndex(score);
    if (index < 0 || isBlank(score, score.notes[index])) return false;
    begun.add(findMeasure(score, index));
    session.apply(changeChosen(score, picks, choices.state), { isSilent: true });
    return true;
  }

  function repeatBar({ points: [[x]], staff }) {
    finish();
    const bar = findBarLine(session.score, { x, staff });
    if (bar) session.apply(changeBar(session.score, bar));
    else say("Reprise : touche une barre de mesure.", true);
    choices.clear();
  }

  /** Efface ce que le griffonnage recouvre : des notes, sinon une mesure vide en trop. */
  function erase(box, { staff, line }) {
    const { posed, notes } = findScribbled(session.score, pending, box, staff);
    posed.forEach(remove);
    if (group && !pending.some((note) => note.group === group)) group = null;
    if (notes.length) commit({ erased: notes });
    else if (!posed.length) {
      finish();
      const x = getOrder({ line, x: getMiddle(box) });
      const before = listAllPlaces().filter((place) => place.isBar && place.x < x);
      const result = deleteBlankMeasure(session.score, before[before.length - 1]?.position ?? 0);
      if (!result) return;
      begun.clear();
      session.apply(result);
    }
  }

  function finish() {
    clearTimeout(timer);
    if (pending.length) commit();
  }
  /** Retire la dernière note posée, pas encore dans la partition. */
  function takeBack() {
    if (!pending.length) return false;
    remove(pending[pending.length - 1]);
    return true;
  }

  function listAllPlaces() {
    return listStaves(paper).flatMap((staff, line) =>
      listPlaces(session.score, staff).map((place) => ({
        ...place,
        x: getOrder({ line, x: place.x }),
      })),
    );
  }

  /**
   * Écrit ce qui attend, d'un seul coup : un seul « Annuler ». `chosen` ou `chosenIndex` : note posée
   * ou déjà écrite à choisir ; `erased` : numéros des notes effacées.
   */
  function commit({ chosen = null, chosenIndex = null, erased = [] } = {}) {
    clearTimeout(timer);
    const items = toItems(pending);
    for (const { drawing } of pending) drawing.remove();
    pending = [];
    group = null;
    const { isAuto } = choices.state;
    const wanted = { chosen, chosenIndex, erased, isAuto };
    const { result, numbers } = writeNotes(session.score, items, listAllPlaces(), wanted);
    const left = [...begun].filter((number) => !numbers.includes(number));
    if (isAuto) result.followUps.push(...completeMeasures(left));
    session.apply(result);
    for (const number of numbers) begun.add(number);
    // La dernière note écrite a servi à faire suivre la portée : la prochaine ne la change pas.
    if (!chosen && chosenIndex == null) session.hold(null);
  }

  /** On arrête d'écrire : la dernière mesure du morceau se complète aussi. */
  function completeBegun() {
    if (!begun.size || !choices.state.isAuto) return;
    const { abc } = session.score;
    session.apply({ abc, followUps: completeMeasures([...begun], { isOver: true }) });
  }

  function isWriting() {
    return Boolean(stroke || pending.length) || Date.now() - endedAt < PAUSE;
  }

  /** Stylet : sans cela, l'iPad attend de voir s'il défile. Main posée : rien ne doit bouger. */
  function keepStill(event) {
    // Annulé, un appui au stylet ne ferait pas de clic : les boutons le reçoivent en entier.
    if (event.target.closest(CONTROLS)) return;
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
