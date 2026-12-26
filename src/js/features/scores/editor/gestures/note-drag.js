/**
 * Une note tenue sous le doigt ou la souris : vers le haut ou le bas, elle change de hauteur ;
 * vers la gauche ou la droite, elle change de place.
 */
import { setCssVariables } from "../../../../shared/dom.js";
import { getPitch, isSounding, listHeads } from "../abc/notes.js";
import { toMidi } from "../../../../shared/abc/pitches.js";
import { readNoteAt } from "../abc/score.js";
import { moveSelectionTo } from "../operations/move.js";
import { moveNote } from "../operations/pitch.js";
import { findHeadAt, listHeadShapes } from "../head-shapes.js";
import { findDropTarget } from "./hit-test.js";
import { createCaret, fadeShapes, moveShapes, resetShapes } from "./moving-shapes.js";
import { createPitchBubble } from "./pitch-bubble.js";

const HOLD_DELAY = 380;
/** Mouvement qui annule l'appui long : la personne fait défiler la page. */
const SCROLL_DISTANCE = 9;
const MIN_DISTANCE = 10;
/** Mouvement du doigt pour un degré. */
const DEGREE_DISTANCE = 14;
const HORIZONTAL_RATIO = 1.2;
const DEFAULT_DEGREE_HEIGHT = 3;

export function createNoteDrag(session, { scroller, paper }, { say, speaker, hearOnce }) {
  const bubble = createPitchBubble();
  const caret = createCaret();
  /** Appui en cours : `{ note, x, y, isHeld, isHorizontal, steps, … }`. */
  let press = null;

  return {
    get isPressed() {
      return Boolean(press);
    },
    get isHeld() {
      return Boolean(press?.isHeld);
    },
    start,
    move,
    end,
    cancel,
  };

  /** Le stylet est précis : il prend la note tout de suite. Le doigt attend, pour faire défiler. */
  function start(note, x, y, { isPen = false } = {}) {
    const { abc, selection } = session.score;
    if (!isSounding(readNoteAt(abc, note))) return;
    const isSelected = selection && !selection.isRange && selection.start === note.textStart;
    const head = findHeadAt(abc, note, y);
    press = { note, head, x, y, isHeld: false, isHorizontal: null, steps: 0 };
    press.timer = setTimeout(hold, isSelected || isPen ? 0 : HOLD_DELAY);
  }

  /** Abandonne l'appui s'il n'a pas encore pris la note. */
  function cancel() {
    if (!press) return;
    clearTimeout(press.timer);
    if (!press.isHeld) press = null;
  }

  function hold() {
    if (!press) return;
    const { note, head } = press;
    const { abc } = session.score;
    freezePage();
    session.hold(note, head);
    const written = listHeads(readNoteAt(abc, note))[head ?? 0];
    Object.assign(press, {
      isHeld: true,
      movedShapes: head == null ? note.shapes : [listHeadShapes(abc, note)[head]],
      pitch: getPitch(written),
      accidental: written.accidental,
      degreeHeight: measureDegree(),
    });
    hearOnce(note);
    navigator.vibrate?.(15);
    say("↕ Glisse vers le haut ou le bas pour changer la note, puis relâche.");
    showBubble();
  }

  /** La page ne doit pas bouger tant que la note est tenue. */
  function freezePage() {
    press.scrollTop = scroller.scrollTop;
    setCssVariables(scroller, { "--height": `${scroller.offsetHeight}px` });
    scroller.classList.add("is-frozen");
  }
  function releasePage(scrollTop) {
    scroller.classList.remove("is-frozen");
    scroller.scrollTop = scrollTop;
    requestAnimationFrame(() => (scroller.scrollTop = scrollTop));
  }

  function measureDegree() {
    const staff = paper.querySelector("svg .abcjs-staff");
    return staff ? staff.getBBox().height / 8 : DEFAULT_DEGREE_HEIGHT;
  }

  function showBubble() {
    const { pitch, accidental, steps, x, y } = press;
    bubble.show({ pitch: pitch + steps, accidental, steps, x, y });
  }

  function move(x, y, event) {
    if (!press) return;
    const distanceX = x - press.x;
    const distanceY = y - press.y;
    const distance = Math.hypot(distanceX, distanceY);
    if (!press.isHeld) {
      if (distance > SCROLL_DISTANCE) cancel();
      return;
    }
    if (event.cancelable) event.preventDefault();
    if (press.isHorizontal == null) {
      if (distance < MIN_DISTANCE) return;
      press.isHorizontal = Math.abs(distanceX) > Math.abs(distanceY) * HORIZONTAL_RATIO;
    }
    if (press.isHorizontal) moveToPlace(x, y, distanceX, distanceY, event.altKey);
    else moveToPitch(Math.round(-distanceY / DEGREE_DISTANCE));
    scroller.scrollTop = press.scrollTop;
  }

  function moveToPlace(x, y, distanceX, distanceY, isCopy) {
    press.isCopy = Boolean(isCopy);
    press.target = findDropTarget(session.score.notes, x, y, [press.note]);
    moveShapes(press.note.shapes, distanceX, distanceY);
    fadeShapes(press.note.shapes);
    caret.show(press.target);
    bubble.hide();
    say(
      press.isCopy
        ? "⧉ Copie : relâche à l’endroit de la flèche bleue."
        : "↔ La note ira à l’endroit de la flèche bleue, même dans une autre mesure. " +
            "Alt pour copier.",
    );
  }

  function moveToPitch(steps) {
    if (steps === press.steps) return;
    press.steps = steps;
    moveShapes(press.movedShapes, 0, -steps * press.degreeHeight);
    const accidental = steps ? "" : press.accidental;
    speaker.play([toMidi(press.pitch + steps, accidental, session.score.signature)]);
    showBubble();
  }

  /** Rend vrai si une note était tenue. */
  function end() {
    bubble.hide();
    caret.hide();
    if (!press) return false;
    clearTimeout(press.timer);
    const { isHeld, note, movedShapes, steps, isHorizontal, target, isCopy, scrollTop } = press;
    press = null;
    if (!isHeld) return false;
    resetShapes([...note.shapes, ...movedShapes]);
    const result = isHorizontal
      ? moveSelectionTo(session.score, target, { isCopy })
      : steps && moveNote(session.score, steps);
    if (result) session.apply(result, { isSilent: true });
    if (!isHorizontal) say(describeSteps(steps));
    else if (!result) say("");
    releasePage(scrollTop);
    return true;
  }
}

function describeSteps(steps) {
  if (!steps) return "";
  const count = Math.abs(steps);
  const verb = steps > 0 ? "montée" : "descendue";
  return `Note ${verb} de ${count} degré${count > 1 ? "s" : ""}.`;
}
