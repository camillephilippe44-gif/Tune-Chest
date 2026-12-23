/** Mesures d'une partition dessinée par abcjs (`visual`) : première voix seulement. */
const TRIPLET = 2 / 3;

/** Notes, silences et barres, dans l'ordre. */
export const listElements = (visual) =>
  (visual.lines || []).flatMap(({ staff }) => staff?.[0]?.voices?.[0] || []);

export const getPickup = (visual) => {
  try {
    return Number(visual.getPickupLength()) || 0;
  } catch {
    return 0;
  }
};
/** Durée d'une mesure, en rondes, et son chiffrage : 6/8 → `{ num: 6, den: 8, length: 0.75 }`. */
export function getMeter(visual) {
  const { num, den } = visual.getMeterFraction?.() || { num: 4, den: 4 };
  return { num, den, length: num / den };
}

/** Rend une fonction à appeler sur chaque note, dans l'ordre : sa durée, triolets compris. */
export function createLengthReader() {
  let multiplier = 1;
  return ({ duration, startTriplet, tripletMultiplier, endTriplet }) => {
    if (startTriplet) multiplier = tripletMultiplier || TRIPLET;
    const length = (Array.isArray(duration) ? duration[0] : duration) * multiplier || 0;
    if (endTriplet) multiplier = 1;
    return length;
  };
}

/**
 * Notes et silences, groupés par mesure écrite : `[[{ element, time, length }]]`, en rondes depuis
 * le début de la mesure. La levée est la première mesure.
 */
export function listWrittenBars(visual) {
  const readLength = createLengthReader();
  const bars = [];
  let bar = [];
  let time = 0;
  for (const element of listElements(visual)) {
    if (element.el_type === "bar" && bar.length) {
      bars.push(bar);
      bar = [];
      time = 0;
    }
    if (element.el_type !== "note") continue;
    const length = readLength(element);
    bar.push({ element, time, length });
    time += length;
  }
  return bar.length ? [...bars, bar] : bars;
}
/** Vrai si la première mesure est une levée : elle ne compte pas. */
export const hasPickup = (visual, bars) => getPickup(visual) > 0 && bars.length > 1;

/** `[{ position, bar }]` : place de chaque note dans le texte, et sa mesure. */
export function markBars(visual) {
  const bars = listWrittenBars(visual);
  const shift = hasPickup(visual, bars) ? 1 : 0;
  return bars
    .flatMap((notes, index) =>
      notes.map(({ element }) => ({
        position: element.startChar,
        bar: Math.max(0, index - shift),
      })),
    )
    .filter(({ position }) => position != null)
    .sort((a, b) => a.position - b.position);
}

/**
 * Mesures dans l'ordre où elles sont jouées. `playedBars` : numéro de la mesure de chaque rang ;
 * `orders` : rang de la mesure de chaque évènement de `timings`.
 */
export function orderBars(timings, marks) {
  const orders = [];
  const playedBars = [];
  let previous = -1;
  for (const { startChar } of timings) {
    const bar = startChar == null ? -1 : findBar(marks, startChar);
    if (bar >= 0 && bar !== previous) {
      playedBars.push(bar);
      previous = bar;
    }
    orders.push(Math.max(0, playedBars.length - 1));
  }
  return { orders, playedBars };
}
/** Mesure de la dernière note écrite avant cet endroit du texte. */
function findBar(marks, position) {
  if (!marks.length) return -1;
  let start = 0;
  let end = marks.length - 1;
  while (start < end) {
    const middle = (start + end + 1) >> 1;
    if (marks[middle].position <= position) start = middle;
    else end = middle - 1;
  }
  return marks[start].bar;
}
