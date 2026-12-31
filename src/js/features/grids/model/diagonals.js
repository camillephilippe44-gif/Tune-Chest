/**
 * Mesure coupée en diagonales : quel découpage pour ses accords, et où écrire chacun.
 *
 * Coordonnées de -1 à 1, le haut vers 1. Une ligne : `[x1, y1, x2, y2]` ; la place d'un accord :
 * `[gauche, bas, droite, haut]`. Un découpage s'appelle d'après la part de chaque accord.
 */
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { last } from "../../../shared/lists.js";

const RISING = [-1, -1, 1, 1];
const FALLING = [-1, 1, 1, -1];
const TO_TOP_LEFT = [-1, 1, 0, 0];
const TO_BOTTOM_LEFT = [-1, -1, 0, 0];
const TO_TOP_RIGHT = [0, 0, 1, 1];
const TO_BOTTOM_RIGHT = [0, 0, 1, -1];
const TO_TOP = [0, 1, 0, 0];
const FROM_CENTER_TO_BOTTOM_LEFT = [0, 0, -1, -1];

const UPPER_LEFT_HALF = [-0.96, 0.04, -0.04, 0.95];
const LOWER_RIGHT_HALF = [0.04, -0.95, 0.96, -0.04];
const UPPER_RIGHT_HALF = [0.04, 0.04, 0.96, 0.95];
const LOWER_LEFT_HALF = [-0.96, -0.95, -0.04, -0.04];
const TOP = [-0.46, 0.5, 0.46, 0.97];
const BOTTOM = [-0.46, -0.97, 0.46, -0.5];
const RIGHT = [0.5, -0.46, 0.97, 0.46];
const LEFT = [-0.97, -0.46, -0.5, 0.46];
const NARROW_LEFT = [-0.97, -0.44, -0.48, 0.44];
const NARROW_RIGHT = [0.48, -0.44, 0.97, 0.44];
const LOW_THIRD = [-0.46, -0.97, 0.46, -0.48];

/**
 * Sens horaire : on commence à gauche. Le trait du bas à gauche, qui sépare le dernier temps du
 * premier, est dans toutes les mesures à quatre temps découpées.
 */
const LAYOUTS = {
  1: { lines: [], areas: [[-0.92, -0.82, 0.92, 0.82]] },
  "1/2,1/2": { lines: [RISING], areas: [UPPER_LEFT_HALF, LOWER_RIGHT_HALF] },
  "3/4,1/4": {
    lines: [TO_BOTTOM_LEFT, TO_BOTTOM_RIGHT],
    areas: [UPPER_LEFT_HALF, [-0.42, -0.97, 0.42, -0.42]],
  },
  "1/4,3/4": {
    lines: [TO_TOP_LEFT, TO_BOTTOM_LEFT],
    areas: [
      [-0.97, -0.42, -0.42, 0.42],
      [0.04, -0.85, 0.95, 0.85],
    ],
  },
  "1/2,1/4,1/4": { lines: [RISING, TO_BOTTOM_RIGHT], areas: [UPPER_LEFT_HALF, RIGHT, BOTTOM] },
  "1/4,1/4,1/2": { lines: [RISING, TO_TOP_LEFT], areas: [LEFT, TOP, LOWER_RIGHT_HALF] },
  "1/4,1/2,1/4": { lines: [FALLING, TO_BOTTOM_LEFT], areas: [LEFT, UPPER_RIGHT_HALF, BOTTOM] },
  "1/4,1/4,1/4,1/4": {
    lines: [RISING, FALLING],
    areas: [NARROW_LEFT, TOP, NARROW_RIGHT, BOTTOM],
  },
  "2/3,1/3": {
    lines: [TO_TOP, TO_BOTTOM_RIGHT],
    areas: [
      [-0.96, -0.85, -0.05, 0.85],
      [0.05, 0.05, 0.97, 0.95],
    ],
  },
  "1/3,2/3": {
    lines: [TO_TOP, FROM_CENTER_TO_BOTTOM_LEFT],
    areas: [
      [-0.97, 0.05, -0.05, 0.95],
      [0.05, -0.85, 0.96, 0.85],
    ],
  },
  "1/3,1/3,1/3": {
    lines: [TO_TOP, FROM_CENTER_TO_BOTTOM_LEFT, TO_BOTTOM_RIGHT],
    areas: [[-0.97, 0.03, -0.05, 0.95], [0.05, 0.03, 0.97, 0.95], LOW_THIRD],
  },
};
/** Dans l'autre sens : on commence en haut, et on tourne vers la gauche. */
const COUNTERCLOCKWISE_AREAS = {
  "3/4,1/4": [
    [-0.95, -0.85, -0.04, 0.85],
    [0.42, -0.42, 0.97, 0.42],
  ],
  "1/4,3/4": [[-0.42, 0.42, 0.42, 0.97], LOWER_LEFT_HALF],
  "1/2,1/4,1/4": [UPPER_LEFT_HALF, BOTTOM, RIGHT],
  "1/4,1/4,1/2": [TOP, LEFT, LOWER_RIGHT_HALF],
  "1/4,1/2,1/4": [TOP, LOWER_LEFT_HALF, RIGHT],
  "1/4,1/4,1/4,1/4": [TOP, NARROW_LEFT, BOTTOM, NARROW_RIGHT],
  "1/3,1/3,1/3": [[-0.97, 0.03, -0.05, 0.95], LOW_THIRD, [0.05, 0.03, 0.97, 0.95]],
};

/** Découpages dont les traits changent aussi : le dernier temps finit au trait du haut à droite. */
const COUNTERCLOCKWISE_LINES = {
  "3/4,1/4": [TO_TOP_RIGHT, TO_BOTTOM_RIGHT],
  "1/4,3/4": [TO_TOP_LEFT, TO_TOP_RIGHT],
  "1/4,1/2,1/4": [FALLING, TO_TOP_RIGHT],
};

/** Temps d'une mesure : ternaire en 6/8, 9/8, 12/8. */
export function countBeats(meter) {
  const match = /^(\d+)\/(\d+)$/.exec(meter || "");
  if (!match) return 4;
  const [count, unit] = match.slice(1).map(Number);
  return unit === 8 && count % 3 === 0 ? count / 3 : count;
}

/**
 * Rend `{ shape, lines, areas, chords }` : chaque accord va dans la place de même rang ; `null` pour
 * une mesure vide.
 */
export function splitDiagonally(bar, meter, isCounterclockwise = false) {
  const chords = [];
  bar.forEach((chord) => {
    if (chord === SAME_CHORD && chords.length) last(chords).length++;
    else chords.push({ chord, length: 1 });
  });
  if (!chords.length) return null;
  const shape = chooseShape(chords, bar.length, countBeats(meter) === 3);
  const areas = (isCounterclockwise && COUNTERCLOCKWISE_AREAS[shape]) || LAYOUTS[shape].areas;
  return {
    shape,
    lines: getLines(shape, isCounterclockwise),
    areas,
    chords: chords.slice(0, areas.length).map(({ chord }) => chord),
  };
}

function chooseShape(chords, total, isTriple) {
  if (chords.length === 1) return "1";
  const shape = chords.map(({ length }) => writeFraction(length, total)).join(",");
  if (isTriple && shape === "1/2,1/2") return "2/3,1/3";
  if (shape in LAYOUTS) return shape;
  if (chords.length === 2) return isTriple ? "2/3,1/3" : "1/2,1/2";
  if (chords.length === 3) return isTriple ? "1/3,1/3,1/3" : "1/2,1/4,1/4";
  return "1/4,1/4,1/4,1/4";
}

function writeFraction(part, total) {
  const divisor = findDivisor(part, total);
  return `${part / divisor}/${total / divisor}`;
}
const findDivisor = (a, b) => (b ? findDivisor(b, a % b) : a);

export const getLines = (shape, isCounterclockwise) =>
  (isCounterclockwise && COUNTERCLOCKWISE_LINES[shape]) || LAYOUTS[shape].lines;
