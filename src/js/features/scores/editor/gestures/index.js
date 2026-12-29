/** Gestes sur la partition : toucher une note, la faire glisser, en choisir plusieurs. */
import { findNoteIndex, selectNote } from "../abc/score.js";
import { extendTo, getAnchor, selectBetween } from "../operations/navigation.js";
import { findHeadAt } from "../head-shapes.js";
import { createGroupDrag } from "./group-drag.js";
import { findNearestNote, findNoteAt } from "./hit-test.js";
import { createLineScroll } from "./line-scroll.js";
import { createNoteDrag } from "./note-drag.js";
import { createSelectionFrame } from "./selection-frame.js";

/** Après un geste, abcjs signale encore un clic : il ne compte pas. */
const IGNORED_CLICK_DELAY = 600;
/** Une note choisie puis tenue n'est jouée qu'une fois. */
const HEARD_DELAY = 1500;

export function watchGestures(session, refs, { say, speaker, braceChoice, tabCursor }) {
  const { paper } = refs;
  let lastGesture = 0;
  /** Hauteur du dernier appui : dans une double note, elle dit quelle note est touchée. */
  let lastY = 0;
  let lastHeard = { start: null, time: 0 };

  function hearOnce(note) {
    const isRecent = Date.now() - lastHeard.time < HEARD_DELAY;
    if (!(isRecent && lastHeard.start === note.start)) session.hear(note);
    lastHeard = { start: note.start, time: Date.now() };
  }
  const tools = { say, speaker, hearOnce };
  const noteDrag = createNoteDrag(session, refs, tools);
  const groupDrag = createGroupDrag(session, tools);
  const frame = createSelectionFrame(session);
  const lineScroll = createLineScroll(paper);
  const markGesture = () => (lastGesture = Date.now());

  const listeners = new AbortController();
  const listen = (target, type, listener, options = {}) =>
    target.addEventListener(type, listener, { signal: listeners.signal, ...options });

  listen(paper, "pointerdown", ({ clientY }) => (lastY = clientY), { capture: true });

  // Souris
  listen(paper, "pointerdown", (event) => {
    if (event.pointerType !== "mouse") return;
    const { score } = session;
    const isShifted = event.shiftKey && score.selection && !session.isChoosingBars;
    // D'abord la tablature : quand elle est seule, les notes de la portée sont cachées dessous.
    const tabNote = isShifted && tabCursor?.findNote(event.clientX, event.clientY);
    const note = findNoteAt(score.notes, event.clientX, event.clientY);
    if (tabNote) {
      extendWithMouse(tabNote);
      event.preventDefault();
    } else if (!note) {
      frame.start(event);
      event.preventDefault();
    } else if (session.isChoosingBars) {
      // Le clic choisit la mesure : rien ne se déplace.
    } else if (isShifted) {
      extendWithMouse(note);
      event.preventDefault();
    } else if (groupDrag.start(note, event)) event.preventDefault();
    else noteDrag.start(note, event.clientX, event.clientY);
  });
  listen(window, "pointermove", (event) => {
    if (groupDrag.isActive) groupDrag.move(event);
    else if (frame.isActive) frame.move(event);
    else if (event.pointerType === "mouse") noteDrag.move(event.clientX, event.clientY, event);
  });
  listen(window, "pointerup", (event) => {
    if (groupDrag.isActive) {
      markGesture();
      groupDrag.end(event);
    } else if (frame.isActive) {
      if (!frame.end()) return;
      markGesture();
      braceChoice.finishFrame();
    } else if (event.pointerType === "mouse" && noteDrag.end()) markGesture();
  });

  function extendWithMouse(note) {
    const { score } = session;
    markGesture();
    const result = selectBetween(score, getAnchor(score), score.notes.indexOf(note));
    const help = ". Glisse-les pour les déplacer (Alt pour copier).";
    session.apply({
      selection: result.selection,
      message: result.message ? result.message + help : "",
    });
  }

  // Doigt et stylet
  listen(
    paper,
    "touchstart",
    (event) => {
      lineScroll.start(event);
      if (event.touches.length !== 1) {
        noteDrag.cancel();
        return;
      }
      const [{ clientX, clientY, touchType }] = event.touches;
      const note = findNoteAt(session.score.notes, clientX, clientY);
      if (!note || session.isChoosingBars) return;
      noteDrag.start(note, clientX, clientY, { isPen: touchType === "stylus" });
    },
    { passive: true },
  );
  listen(
    paper,
    "touchmove",
    (event) => {
      const [{ clientX, clientY }] = event.touches;
      noteDrag.move(clientX, clientY, event);
      if (session.isLine && !noteDrag.isHeld) lineScroll.move(event);
    },
    { passive: false },
  );
  for (const type of ["touchend", "touchcancel"]) {
    listen(paper, type, () => {
      if (!noteDrag.isHeld) lineScroll.end();
      if (noteDrag.end()) markGesture();
    });
  }
  listen(paper, "contextmenu", (event) => {
    if (noteDrag.isPressed) event.preventDefault();
  });

  // Accolade : n'importe quel endroit de la mesure convient.
  listen(paper, "click", ({ clientX, clientY }) => {
    if (!session.isChoosingBars || Date.now() - lastGesture < IGNORED_CLICK_DELAY) return;
    const note = findNearestNote(session.score.notes, clientX, clientY);
    if (note) braceChoice.touch(note);
  });
  // Tablature : un clic choisit la note et la corde, même là où il n'y a pas de chiffre.
  listen(paper, "click", ({ clientX, clientY }) => {
    if (session.isChoosingBars || Date.now() - lastGesture < IGNORED_CLICK_DELAY) return;
    const { score } = session;
    const note = session.isExtending && score.selection && tabCursor?.findNote(clientX, clientY);
    if (note) session.apply(extendTo(score, score.notes.indexOf(note)));
    else tabCursor?.placeAt(clientX, clientY);
  });

  /** Note touchée, signalée par abcjs. */
  function touch(element) {
    if (session.isChoosingBars || Date.now() - lastGesture < IGNORED_CLICK_DELAY) return;
    const { score } = session;
    const note = findTouchedNote(score, element);
    if (!note) return;
    if (session.isExtending && score.selection) {
      markGesture();
      session.apply(extendTo(score, score.notes.indexOf(note)));
      return;
    }
    if (element === note.element) tabCursor?.touchStaff();
    session.apply({ selection: selectNote(note), head: readHead(note, element) });
    hearOnce(note);
    showSelectedNote(session.score);
  }
  /** Un chiffre de tablature ne dit pas laquelle des deux notes est touchée. */
  function readHead(note, element) {
    return element === note.element ? findHeadAt(session.score.abc, note, lastY) : null;
  }
  return { touch, stop: () => listeners.abort() };
}

/** Un chiffre de tablature désigne la note qui commence au même endroit. */
function findTouchedNote({ notes, toPosition }, element) {
  const note = notes.find((candidate) => candidate.element === element);
  if (note || element?.el_type !== "tabNumber") return note;
  return notes[findNoteIndex(notes, toPosition(element.startChar))];
}

function showSelectedNote({ notes, selection }) {
  const note = selection && notes[findNoteIndex(notes, selection.start)];
  requestAnimationFrame(() => note?.shapes[0]?.scrollIntoView({ block: "nearest" }));
}
