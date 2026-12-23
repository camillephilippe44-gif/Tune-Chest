/** Curseur de lecture : colore la note jouée, sur la portée ou dans le texte ABC. */
import { getWholeDuration, listShapes } from "../score-view/abcjs-timing.js";
import { findAbcText } from "../score-view/drawn-scores.js";

const PLAYED = "hl";

let coloured = [];
let lastIndex = -1;

export function clearCursor() {
  removeColour();
  lastIndex = -1;
}

function removeColour() {
  for (const element of coloured) element.classList.remove(PLAYED);
  coloured = [];
}

/** `time` : moment joué, en rondes. */
export function showCursor(visual, time) {
  const { noteTimings: timings } = visual;
  const wholeDuration = getWholeDuration(visual);
  if (!timings?.length || !wholeDuration) return;
  const index = findMoment(timings, time * wholeDuration);
  if (index === lastIndex) return;
  lastIndex = index;
  removeColour();
  const moment = timings[index];
  if (moment.type !== "event" || !moment.elements) return;
  const tabNumbers = (shape) => shape._tb || [];
  const shapes = listShapes(moment).flatMap((shape) => [shape, ...tabNumbers(shape)]);
  coloured = [...findLetters(visual, moment), ...shapes].filter(({ classList }) => classList);
  for (const element of coloured) element.classList.add(PLAYED);
}

/** Dernier moment commencé, trouvé par dichotomie : le curseur est rafraîchi 30 fois par seconde. */
function findMoment(timings, milliseconds) {
  let low = 0;
  let high = timings.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (timings[middle].milliseconds <= milliseconds) low = middle;
    else high = middle - 1;
  }
  return low;
}

function findLetters(visual, { startCharArray, startChar }) {
  const text = findAbcText(visual);
  if (!text) return [];
  return (startCharArray || [startChar])
    .map((start) => text.querySelector(`[data-s="${start}"]`))
    .filter(Boolean);
}
