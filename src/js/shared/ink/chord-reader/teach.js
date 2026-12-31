/**
 * « Apprendre mon écriture » : la personne écrit deux fois chaque signe courant, en autant de traits
 * et de temps qu'elle veut : seul un bouton passe au signe suivant.
 */
import { toast } from "../../../bridges/common.js";
import { loadTemplates, openDialog } from "../../dom.js";
import { createInkTrace } from "../ink-trace.js";
import { isScrollingFinger, listMoves, notePen } from "../pen.js";
import html from "./teach.html";
import { saveLearnedSigns } from "./learned-signs.js";
import { USUAL_SIGNS } from "./spelling.js";

const render = loadTemplates(html);
const TIMES = 2;
const SHOWN = { "#": "♯", b: "♭" };

/** `onLearned` : l'écriture vient d'être gardée. */
export function teachWriting(onLearned) {
  const { dialog, pad, sign, count, close, clear, next } = render("teach-writing").refs;
  const wanted = Array.from({ length: TIMES }, () => USUAL_SIGNS).flat();
  const learned = [];
  let position = 0;
  let strokes = [];
  let stroke = null;
  let ink = null;
  const closeDialog = openDialog(dialog, () => ink?.remove());
  close.addEventListener("click", closeDialog);
  clear.addEventListener("click", () => {
    clearInk();
    show();
  });
  next.addEventListener("click", goOn);
  pad.addEventListener("pointerdown", start);
  pad.addEventListener("pointermove", follow);
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
  show();

  function show() {
    const wantedSign = wanted[position];
    sign.textContent = SHOWN[wantedSign] || wantedSign;
    count.textContent = `${position + 1} / ${wanted.length}`;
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
    if (strokes.length) learned.push({ sign: wanted[position], strokes });
    clearInk();
    position++;
    if (position < wanted.length) {
      show();
      return;
    }
    closeDialog();
    if (!learned.length) return;
    saveLearnedSigns(learned);
    onLearned();
    toast("✍️ Écriture apprise", "L’appli s’en sert dès maintenant.");
  }
}
