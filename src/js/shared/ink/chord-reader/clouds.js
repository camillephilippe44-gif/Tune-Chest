/**
 * Ressemblance de deux tracés : chacun devient un nuage de points, sans tenir compte de l'ordre ni
 * du sens des traits. D'après l'algorithme « $P » (Vatavu, Anthony, Wobbrock). Aucun accès à
 * l'écran.
 */
import { last } from "../../lists.js";

const POINT_COUNT = 28;
const START_STEP = 5;
/** Part de la direction du trait dans la ressemblance. */
const LEAN_WEIGHT = 0.1;

const measure = ([x, y], [otherX, otherY]) => Math.hypot(otherX - x, otherY - y);

export function getBox(strokes) {
  const points = strokes.flat();
  const [across, down] = [0, 1].map((axis) => points.map((point) => point[axis]));
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [top, bottom] = [Math.min(...down), Math.max(...down)];
  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

const getLength = (stroke) =>
  stroke.slice(1).reduce((sum, point, index) => sum + measure(stroke[index], point), 0);

/** Direction d'un trait, la même dans les deux sens : angle doublé. */
function getLean(across, down) {
  const angle = 2 * Math.atan2(down, across);
  return [Math.cos(angle) * LEAN_WEIGHT, Math.sin(angle) * LEAN_WEIGHT];
}

/** Points à égale distance le long des traits : `[x, y, direction, direction]`. */
function resample(strokes) {
  const total = strokes.reduce((sum, stroke) => sum + getLength(stroke), 0);
  if (!total) return Array.from({ length: POINT_COUNT }, () => [...strokes[0][0], 0, 0]);
  const step = total / (POINT_COUNT - 1);
  const points = [];
  let wanted = 0;
  let travelled = 0;
  for (const stroke of strokes) {
    for (let index = 1; index < stroke.length; index++) {
      const [from, to] = [stroke[index - 1], stroke[index]];
      const length = measure(from, to);
      while (length && wanted <= travelled + length + 1e-9 && points.length < POINT_COUNT) {
        const share = (wanted - travelled) / length;
        const [across, down] = [to[0] - from[0], to[1] - from[1]];
        points.push([from[0] + across * share, from[1] + down * share, ...getLean(across, down)]);
        wanted += step;
      }
      travelled += length;
    }
  }
  while (points.length < POINT_COUNT) points.push([...last(last(strokes)), 0, 0]);
  return points;
}

/** `{ points, ratio }` : taille ramenée à 1, centre à 0 ; `ratio` : largeur sur hauteur. */
export function createCloud(strokes) {
  const { width, height } = getBox(strokes);
  const size = Math.max(width, height) || 1;
  const points = resample(strokes);
  const [centerX, centerY] = [0, 1].map(
    (axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length,
  );
  return {
    points: points.map(([x, y, ...lean]) => [(x - centerX) / size, (y - centerY) / size, ...lean]),
    ratio: (width + size * 0.08) / (height + size * 0.08),
  };
}

/** Distance moyenne entre deux nuages ; `limit` : au-delà, inutile de finir. */
export function compareClouds({ points }, { points: others }, limit = Infinity) {
  let best = limit;
  for (let start = 0; start < POINT_COUNT; start += START_STEP) {
    best = Math.min(best, match(points, others, start, best), match(others, points, start, best));
  }
  return best;
}

function match(points, others, start, limit) {
  const isTaken = new Uint8Array(POINT_COUNT);
  const highest = limit * (POINT_COUNT / 2 + 0.5);
  let sum = 0;
  for (let count = 0; count < POINT_COUNT; count++) {
    const [x, y, leanX, leanY] = points[(start + count) % POINT_COUNT];
    let nearest = -1;
    let shortest = Infinity;
    for (let index = 0; index < POINT_COUNT; index++) {
      if (isTaken[index]) continue;
      const other = others[index];
      const distance =
        (other[0] - x) ** 2 +
        (other[1] - y) ** 2 +
        (other[2] - leanX) ** 2 +
        (other[3] - leanY) ** 2;
      if (distance >= shortest) continue;
      shortest = distance;
      nearest = index;
    }
    isTaken[nearest] = 1;
    // Les premiers points trouvent toujours une bonne place : ils comptent plus.
    sum += Math.sqrt(shortest) * (1 - count / POINT_COUNT);
    if (sum > highest) return Infinity;
  }
  return sum / (POINT_COUNT / 2 + 0.5);
}
