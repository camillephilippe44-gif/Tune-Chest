/** Note touchée sur une partition : la plus proche du doigt, même s'il est un peu à côté. */
import { getWholeDuration, listShapes } from "../score-view/abcjs-timing.js";

const NOTE = ".abcjs-note";
const VERTICAL_MARGIN = 30;
/** Au-dessus ou en dessous de la note, le doigt compte comme un peu plus loin. */
const OUTSIDE_PENALTY = 8;
const MAX_DISTANCE = 28;

/** Moment de la note touchée, en rondes ; un nombre négatif s'il n'y en a pas. */
export function findTouchedTime(element, visual, event) {
  const note = event.target.closest?.(NOTE) || findNearestNote(element, event);
  const wholeDuration = getWholeDuration(visual);
  if (!note || !visual.noteTimings || !wholeDuration) return -1;
  const isTouched = (shape) => shape === note || shape.contains?.(note) || note.contains(shape);
  const moment = visual.noteTimings.find(
    (timing) => timing.type === "event" && listShapes(timing).some(isTouched),
  );
  return moment ? moment.milliseconds / wholeDuration : -1;
}

function findNearestNote(element, { clientX, clientY }) {
  let nearest = null;
  let shortest = Infinity;
  for (const note of element.querySelectorAll(NOTE)) {
    const { left, right, top, bottom } = note.getBoundingClientRect();
    if (clientY < top - VERTICAL_MARGIN || clientY > bottom + VERTICAL_MARGIN) continue;
    const isOutside = clientY < top || clientY > bottom;
    const distance = Math.abs(clientX - (left + right) / 2) + (isOutside ? OUTSIDE_PENALTY : 0);
    if (distance >= shortest) continue;
    shortest = distance;
    nearest = note;
  }
  return shortest > MAX_DISTANCE ? null : nearest;
}
