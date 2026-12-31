/** « Apprendre mon écriture » : la personne écrit deux fois chaque signe courant. */
import { toast } from "../../../bridges/common.js";
import { loadTemplates, openDialog } from "../../dom.js";
import { createInkTrace } from "../ink-trace.js";
import { listMoves } from "../pen.js";
import html from "./teach.html";
import { getLearnedSigns, saveLearnedSigns } from "./learned-signs.js";
import { USUAL_SIGNS } from "./spelling.js";

const render = loadTemplates(html);
const TIMES = 2;
/** Attente après le dernier trait, avant de passer au signe suivant. */
const PAUSE = 750;
const SHOWN = { "#": "♯", b: "♭" };

/** Ligne d'aide montrée pendant qu'on écrit les accords. */
export function createWritingHelp() {
  const { help, teach } = render("writing-help").refs;
  const isLearned = getLearnedSigns().length > 0;
  teach.textContent = isLearned ? "Réapprendre mon écriture" : "Apprendre mon écriture";
  teach.addEventListener("click", teachWriting);
  return help;
}

function teachWriting() {
  const { dialog, pad, sign, count, close, skip } = render("teach-writing").refs;
  const wanted = Array.from({ length: TIMES }, () => USUAL_SIGNS).flat();
  const learned = [];
  let position = 0;
  let strokes = [];
  let stroke = null;
  let ink = null;
  let timer;
  const closeDialog = openDialog(dialog, () => {
    clearTimeout(timer);
    ink?.remove();
  });
  close.addEventListener("click", closeDialog);
  skip.addEventListener("click", goOn);
  pad.addEventListener("pointerdown", start);
  pad.addEventListener("pointermove", follow);
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
  show();

  function show() {
    const wantedSign = wanted[position];
    sign.textContent = SHOWN[wantedSign] || wantedSign;
    count.textContent = `${position + 1} / ${wanted.length}`;
  }

  function start({ pointerId, clientX, clientY }) {
    if (stroke) return;
    clearTimeout(timer);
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
    strokes.push(stroke.points);
    stroke = null;
    timer = setTimeout(keep, PAUSE);
  }

  function keep() {
    const hasInk = strokes.some((points) => points.length > 2);
    if (!hasInk) return;
    learned.push({ sign: wanted[position], strokes });
    goOn();
  }

  function goOn() {
    clearTimeout(timer);
    ink?.remove();
    ink = null;
    strokes = [];
    position++;
    if (position < wanted.length) {
      show();
      return;
    }
    if (learned.length) saveLearnedSigns(learned);
    closeDialog();
    if (learned.length) toast("✍️ Écriture apprise", "L’appli s’en sert dès maintenant.");
  }
}
