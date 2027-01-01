/**
 * Lit les signes qui ne sont pas des notes : silences, ♯ ♭ ♮ et le 3 des triolets. Ils s'écrivent en
 * quelques traits qui se suivent. Aucun accès à l'écran ; tout se mesure en interlignes.
 */
import { last } from "../../../../shared/lists.js";
import { compareClouds, createCloud, getBox } from "../../../../shared/ink/chord-reader/clouds.js";
import { cutStrokes, getLength, measureBox } from "./pieces.js";
import { CLOUDS } from "./sign-drawings.js";

const MOST_STROKES = 4;
const SIGN_WIDTH = 2.4;
const SIGN_HEIGHT = 4.2;
/** Au-delà, le tracé ne ressemble à rien de connu. */
const FARTHEST = 0.17;
/** Un rond noirci a beaucoup d'encre pour sa taille. */
const MOST_INK = 3.1;
const NEAR_STEM = 0.5;
/** Le 3 d'un triolet frôle souvent la barre de croches. */
const OVERLAP = 0.05;
const LONG_STEM = 1.6;

const ACCIDENTAL_CUT = { shortestStem: 0.9, sameStem: 0.25, smallestRest: 0.3 };
const SIDES = [0.25, 1.5];
/** Dans un bécarre, les deux traits verticaux sont décalés. */
const NATURAL_SHIFT = 0.14;
const BOWL = { width: [0.25, 1.5], height: [0.4, 1.9] };

/** Nombre de traits, au plus. */
const STROKE_COUNTS = { quarter: 1, eighth: 2, sixteenth: 3, three: 1 };
const RESTS = { quarter: [1, 4], eighth: [1, 8], sixteenth: [1, 16] };
const REST_HEIGHTS = { quarter: [1.5, 4.2], eighth: [1, 2.9], sixteenth: [1.3, 3.8] };
const REST_PLACE = [0.7, 3.3];
const THREE_HEIGHT = [0.6, 2.6];

const isBetween = (value, [least, most]) => value >= least && value <= most;

/**
 * Rend `{ rests: [{ x, box, length }], accidentals: [{ x, y, sign }], triplets: [{ x, y }], strokes }` ;
 * `strokes` : les traits qui restent, pour les notes.
 */
export function readSigns(strokes) {
  const found = { rests: [], accidentals: [], triplets: [] };
  const kept = [];
  for (let start = 0; start < strokes.length;) {
    const sign = findSign(strokes, start);
    if (!sign) {
      kept.push(strokes[start]);
      start++;
      continue;
    }
    const { kind, count, ...rest } = sign;
    found[kind].push(rest);
    start += count;
  }
  return { ...found, strokes: kept };
}

/** Le signe le plus long qui commence à ce trait. */
function findSign(strokes, start) {
  for (let count = Math.min(MOST_STROKES, strokes.length - start); count; count--) {
    const run = strokes.slice(start, start + count);
    const { width, height } = getBox(run);
    if (width > SIGN_WIDTH || height > SIGN_HEIGHT) continue;
    const others = strokes.filter((stroke) => !run.includes(stroke));
    const sign = readAccidental(run, others) || readDrawing(run, others);
    if (sign) return { ...sign, count };
  }
  return null;
}

// Altérations
function readAccidental(run, others) {
  const { stems, pieces } = cutStrokes(run, ACCIDENTAL_CUT);
  const boxes = pieces.map(measureBox);
  if (stems.length === 2) return readSharp(stems, boxes, run);
  const isFlat = stems.length === 1 && run.length <= 2 && isFlatSign(stems[0], pieces, others);
  if (!isFlat) return null;
  const { x, y } = boxes[0];
  return { kind: "accidentals", sign: "_", x, y };
}

function readSharp(stems, boxes, run) {
  const [left, right] = [...stems].sort((a, b) => a.x - b.x);
  const flats = boxes.filter(({ width, height }) => width > height);
  if (!isBetween(right.x - left.x, SIDES) || flats.length < 2) return null;
  if (flats.length < boxes.length) return null;
  const box = getBox(run);
  const shift = box.height * NATURAL_SHIFT;
  const isNatural = right.top - left.top > shift && right.bottom - left.bottom > shift;
  return {
    kind: "accidentals",
    sign: isNatural ? "=" : "^",
    x: (box.left + box.right) / 2,
    y: (Math.max(left.top, right.top) + Math.min(left.bottom, right.bottom)) / 2,
  };
}

/** Une panse ouverte en bas à droite d'un trait ; une note, elle, a son rond à gauche ou en haut. */
function isFlatSign(stem, pieces, others) {
  if (pieces.length !== 1) return false;
  const [piece] = pieces;
  const box = measureBox(piece);
  const height = stem.bottom - stem.top;
  const isBowl =
    isBetween(box.width, BOWL.width) &&
    isBetween(box.height, BOWL.height) &&
    box.x > stem.x + box.width * 0.2 &&
    box.left > stem.x - 0.35 &&
    box.top > stem.top + height * 0.25 &&
    Math.abs(box.bottom - stem.bottom) < 0.7;
  if (!isBowl || getLength(piece) / Math.max(box.width, box.height) > MOST_INK) return false;
  // Rond en haut de la queue : c'est une note et son crochet.
  const middle = (stem.top + stem.bottom) / 2;
  return !others.some((stroke) => {
    const { left, right, top, y } = measureBox(stroke);
    const isNear = left < stem.x + NEAR_STEM && right > stem.x - NEAR_STEM * 2;
    return isNear && top > stem.top - 1.2 && y < middle;
  });
}

// Silences et chiffre 3
function readDrawing(run, others) {
  const box = getBox(run);
  if (run.some(isHeadOrStem) || isOnStem(box, others)) return null;
  const name = recognize(run);
  if (run.length > STROKE_COUNTS[name]) return null;
  const [x, y] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
  if (name === "three") {
    return isBetween(box.height, THREE_HEIGHT) ? { kind: "triplets", x, y } : null;
  }
  const length = RESTS[name];
  const isRest = length && isBetween(box.height, REST_HEIGHTS[name]) && isBetween(y, REST_PLACE);
  return isRest ? { kind: "rests", x, box, length } : null;
}

/** Un trait droit, un rond, ou une note faite d'un seul geste. */
function isHeadOrStem(stroke) {
  const { width, height } = measureBox(stroke);
  if (height >= LONG_STEM && width < height / 7) return true;
  const { stems, pieces } = cutStrokes([stroke]);
  return stems.length > 1 || pieces.some(isHead);
}

function isHead(piece) {
  const { width, height } = measureBox(piece);
  const size = Math.max(width, height);
  if (size < 0.5) return false;
  const [[startX, startY], [endX, endY]] = [piece[0], last(piece)];
  const isClosed = Math.hypot(endX - startX, endY - startY) < size * 0.3;
  const ink = getLength(piece) / size;
  return ink > MOST_INK || (isClosed && ink > 1.9);
}

function recognize(run) {
  const cloud = createCloud(run);
  let best = { distance: FARTHEST };
  for (const { name, cloud: known } of CLOUDS) {
    const ratio = Math.abs(Math.log(cloud.ratio / known.ratio)) * 0.05;
    const limit = best.distance - ratio;
    const distance = compareClouds(cloud, known, limit);
    if (distance < limit) best = { name, distance: distance + ratio };
  }
  return best.name;
}

/** Un crochet ou un rond touche la queue de sa note ; un silence est seul. */
function isOnStem(box, others) {
  return others
    .flatMap((stroke) => cutStrokes([stroke]).stems)
    .some(
      ({ x, top, bottom }) =>
        bottom - top >= LONG_STEM &&
        x > box.left - NEAR_STEM &&
        x < box.right + NEAR_STEM &&
        top < box.bottom - OVERLAP &&
        bottom > box.top + OVERLAP,
    );
}
