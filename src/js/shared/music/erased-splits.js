/**
 * Rayer un trait de découpage pour l'enlever : un griffonnage au stylet efface les traits qu'il
 * recouvre. Aucun accès à l'écran. Coordonnées dans la case : voir drawn-splits.js.
 */
import { CONTINUES, isChord, listParts, SPLITS } from "./bar-places.js";
import {
  completeShape,
  findDrawnShape,
  getBeats,
  listRays,
  listStarts,
  RAYS,
  readShape,
  WHOLE,
} from "./drawn-splits.js";

/** Un griffonnage change au moins trois fois de sens, d'au moins sept pixels. */
const MIN_TURNS = 3;
const MIN_SWING = 7;
/** Sens regardés : de côté, de haut en bas, et les deux diagonales. */
const AXES = [
  [1, 0],
  [0, 1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [Math.SQRT1_2, -Math.SQRT1_2],
];

/** Tout près d'un trait, et du même ordre que sur le trait le plus rayé. */
const NEAR = 0.14;
const ENOUGH = 1 / 3;
const STEP = 0.04;
/** Tous les traits se touchent au centre : il ne compte pour aucun. */
const [NEAREST_CENTER, FARTHEST] = [0.25, 1.15];

/** `points` en pixels : `[[x, y]]`. `turns` : changements de sens attendus. */
export const isScribble = (points, turns = MIN_TURNS) =>
  AXES.some(
    ([alongX, alongY]) => countTurns(points.map(([x, y]) => x * alongX + y * alongY)) >= turns,
  );

/** Changements de sens, sans compter les petits tremblements. */
function countTurns(values) {
  let direction = 0;
  let turns = 0;
  let farthest = values[0];
  for (const value of values) {
    const move = value - farthest;
    if (direction && move * direction > 0) farthest = value;
    else if (Math.abs(move) >= MIN_SWING) {
      if (direction) turns++;
      direction = Math.sign(move);
      farthest = value;
    }
  }
  return turns;
}

/**
 * Forme de la mesure sans les traits rayés ; `null` si aucun ne l'est. `isSlanted` : la case est
 * coupée en diagonales, sinon par des traits verticaux.
 */
export function eraseLines(bar, stroke, options) {
  const points = spreadPoints(stroke);
  return options.isSlanted
    ? eraseRays(bar, points, options)
    : eraseVerticals(bar, points, options.isTriple);
}

function eraseRays(bar, points, { isTriple, isCounterclockwise }) {
  const rays = listRays(readShape(bar, isTriple), isCounterclockwise);
  const erased = findErased(
    rays,
    (name) => points.filter((point) => isNearRay(point, name)).length,
  );
  if (!erased.length) return rays.length && isAtCenter(points) ? WHOLE : null;
  const kept = rays.filter((name) => !erased.includes(name));
  if (kept.length < 2) return WHOLE;
  // Mesure à trois temps : elle a un trait vers le haut.
  if (rays.includes("t")) return kept.includes("t") ? findDrawnShape(kept) : WHOLE;
  return completeShape(kept, isCounterclockwise);
}

/** Griffonné là où tous les traits se rejoignent : ils s'en vont tous. */
function isAtCenter(points) {
  return [0, 1].every((axis) => {
    const sum = points.reduce((total, point) => total + point[axis], 0);
    return Math.abs(sum / points.length) < NEAREST_CENTER;
  });
}

function isNearRay([x, y], name) {
  const [towardX, towardY] = RAYS[name];
  const length = Math.hypot(towardX, towardY);
  const along = (x * towardX + y * towardY) / length ** 2;
  const distance = Math.abs(x * towardY - y * towardX) / length;
  return distance < NEAR && along > NEAREST_CENTER && along < FARTHEST;
}

function eraseVerticals(bar, points, isTriple) {
  const parts = listParts(bar);
  const total = parts.reduce((sum, { length }) => sum + length, 0);
  const starts = listStarts(getBeats(readShape(bar, isTriple)));
  /** Place du trait à l'écran, de -1 à 1. */
  const place = (start) => {
    const { index } = parts[starts.indexOf(start)] || { index: start * total };
    return (index / total) * 2 - 1;
  };
  const erased = findErased(
    starts.slice(1),
    (start) => points.filter(([x]) => Math.abs(x - place(start)) < NEAR).length,
  );
  if (!erased.length) return null;
  const kept = starts.filter((start) => !erased.includes(start)).join();
  return SPLITS.find(({ beats }) => listStarts(beats).join() === kept)?.shape || WHOLE;
}

function findErased(lines, count) {
  const counts = lines.map(count);
  const most = Math.max(0, ...counts);
  return lines.filter((_, index) => most > 0 && counts[index] >= most * ENOUGH);
}

/** Points à égale distance : un trait rapide en envoie peu. */
function spreadPoints(stroke) {
  return stroke.flatMap(([x, y], index) => {
    const [nextX, nextY] = stroke[index + 1] || [x, y];
    const count = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / STEP));
    return Array.from({ length: count }, (_, step) => [
      x + ((nextX - x) * step) / count,
      y + ((nextY - y) * step) / count,
    ]);
  });
}

/** Réunit les places d'une mesure : chacune garde son accord, sinon le premier de ceux réunis. */
export function mergeBar(bar, shape) {
  const total = Math.max(1, bar.length);
  const chords = listParts(bar)
    .filter(({ chord }) => isChord(chord))
    .map(({ chord, index }) => ({ chord, start: index / total }));
  const beats = getBeats(shape);
  const starts = listStarts(beats);
  const findChord = (start) => {
    const end = starts[starts.indexOf(start) + 1] ?? 1;
    return chords.find((one) => one.start >= start && one.start < end)?.chord || "";
  };
  if (shape === WHOLE) return [findChord(0)].filter(Boolean);
  return beats.map((beat, index) =>
    beat === CONTINUES ? CONTINUES : findChord(index / beats.length),
  );
}
