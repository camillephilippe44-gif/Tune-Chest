/**
 * « Apprendre mon écriture » : la personne écrit chaque signe une fois par tour, en autant de traits
 * et de temps qu'elle veut : seul un bouton passe au signe suivant. Chaque signe est gardé aussitôt.
 */
import { toast } from "../../../bridges/common.js";
import { loadTemplates, openDialog } from "../../dom.js";
import { createInkTrace } from "../ink-trace.js";
import { isScrollingFinger, listMoves, notePen } from "../pen.js";
import html from "./teach.html";
import { addLearnedSigns, forgetLearnedSigns, getLearnedSigns } from "./learned-signs.js";
import { TAUGHT_SIGNS } from "./spelling.js";

const render = loadTemplates(html);
const SHOWN = { "#": "♯", b: "♭" };

/** `onLearned` : l'écriture vient d'être gardée. */
export function teachWriting(onLearned) {
  const {
    dialog,
    pad,
    sign,
    count,
    close,
    clear,
    next,
    forget,
    exercise,
    end: ending,
    again,
    done,
  } = render("teach-writing").refs;
  let position = 0;
  let isChanged = false;
  let strokes = [];
  let stroke = null;
  let ink = null;
  const closeDialog = openDialog(dialog, () => {
    ink?.remove();
    if (isChanged) onLearned();
  });
  close.addEventListener("click", closeDialog);
  clear.addEventListener("click", () => {
    clearInk();
    show();
  });
  next.addEventListener("click", goOn);
  forget.hidden = !getLearnedSigns().length;
  forget.addEventListener("click", () => {
    forgetLearnedSigns();
    isChanged = true;
    forget.hidden = true;
    toast("Écriture oubliée", "Tu peux recommencer à zéro.");
  });
  done.addEventListener("click", closeDialog);
  again.addEventListener("click", startRound);
  pad.addEventListener("pointerdown", start);
  pad.addEventListener("pointermove", follow);
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
  startRound();

  function startRound() {
    position = 0;
    exercise.hidden = false;
    ending.hidden = true;
    show();
  }

  function show() {
    const wantedSign = TAUGHT_SIGNS[position];
    sign.textContent = SHOWN[wantedSign] || wantedSign;
    count.textContent = `${position + 1} / ${TAUGHT_SIGNS.length}`;
    clear.hidden = !strokes.length;
    next.textContent = strokes.length ? "Suivant" : "Passer";
    next.classList.toggle("p", strokes.length > 0);
  }

  function start(event) {
    // La paume posée à côté du stylet ne compte pas.
    if (stroke || isScrollingFinger(event)) return;
    notePen(event);
    const { pointerId, clientX, clientY } = event;
    ink ??= createInkTrace(dialog);
    const points = [[clientX, clientY]];
    stroke = { pointerId, points, redraw: ink.addStroke(points) };
    try {
      pad.setPointerCapture(pointerId);
    } catch {
      // Stylet déjà levé.
    }
  }

  function follow(event) {
    if (event.pointerId !== stroke?.pointerId) return;
    stroke.points.push(...listMoves(event).map(({ clientX, clientY }) => [clientX, clientY]));
    stroke.redraw();
  }

  function end({ pointerId }) {
    if (pointerId !== stroke?.pointerId) return;
    if (stroke.points.length > 1) strokes.push(stroke.points);
    stroke = null;
    show();
  }

  function clearInk() {
    ink?.remove();
    ink = null;
    strokes = [];
  }

  function goOn() {
    if (strokes.length) {
      addLearnedSigns([{ sign: TAUGHT_SIGNS[position], strokes }]);
      isChanged = true;
    }
    clearInk();
    position++;
    if (position < TAUGHT_SIGNS.length) {
      show();
      return;
    }
    exercise.hidden = true;
    ending.hidden = false;
  }
}
