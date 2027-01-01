/**
 * Découpe des traits de musique : queues verticales, et ce qui reste (rond, crochet, barre). Une note
 * écrite sans lever le stylet donne plusieurs morceaux. Aucun accès à l'écran ; tout se mesure en
 * interlignes, y vers le bas.
 */
import { last } from "../../../../shared/lists.js";
import { getBox } from "../../../../shared/ink/chord-reader/clouds.js";

const STEP = 0.1;
const TREMBLE = 0.22;
/** Points de part et d'autre qui donnent la direction du trait. */
const REACH = 3;
const STEEP = 2;
/** `sameStem` : deux passages sur la même queue. */
const NOTE_CUT = { shortestStem: 1.6, sameStem: 0.5, smallestRest: 0.35 };

export const measureBox = (points) => {
  const box = getBox([points]);
  return { ...box, x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
};

/** Longueur du trait, sans compter les petits tremblements. */
export function getLength(points) {
  let [from] = points;
  let length = 0;
  for (const point of points) {
    const move = Math.hypot(point[0] - from[0], point[1] - from[1]);
    if (move < TREMBLE) continue;
    length += move;
    from = point;
  }
  return length;
}

/** Points tous les dixièmes d'interligne. */
export function spread(points) {
  const result = [points[0]];
  points.slice(1).forEach(([x, y]) => {
    const [fromX, fromY] = last(result);
    const count = Math.floor(Math.hypot(x - fromX, y - fromY) / STEP);
    for (let step = 1; step <= count; step++) {
      result.push([fromX + ((x - fromX) * step) / count, fromY + ((y - fromY) * step) / count]);
    }
  });
  return result;
}

/** Sens vertical en ce point : 1, -1, ou 0 si le trait n'est pas vertical. */
function getSlope(points, index) {
  const [fromX, fromY] = points[Math.max(0, index - REACH)];
  const [toX, toY] = points[Math.min(points.length - 1, index + REACH)];
  const [across, down] = [toX - fromX, toY - fromY];
  return Math.abs(down) >= Math.abs(across) * STEEP ? Math.sign(down) : 0;
}

/** `{ stems: [{ x, top, bottom }], pieces: [points] }` */
export function cutStrokes(strokes, { shortestStem, sameStem, smallestRest } = NOTE_CUT) {
  const stems = [];
  const pieces = [];
  for (const stroke of strokes) {
    const points = spread(stroke);
    const slopes = points.map((_, index) => getSlope(points, index));
    let rest = [];
    for (let start = 0; start < points.length;) {
      let end = start + 1;
      while (end < points.length && slopes[end] === slopes[start]) end++;
      const run = points.slice(start, end);
      const { left, right, top, bottom } = measureBox(run);
      if (slopes[start] && bottom - top >= shortestStem) {
        addStem({ x: (left + right) / 2, top, bottom });
        addPiece(rest, rest.length === points.length);
        rest = [];
      } else rest.push(...run);
      start = end;
    }
    addPiece(rest, rest.length === points.length);
  }
  return { stems, pieces };

  function addStem(stem) {
    const same = stems.find(
      ({ x, top, bottom }) =>
        Math.abs(x - stem.x) < sameStem && top < stem.bottom && bottom > stem.top,
    );
    if (!same) stems.push(stem);
    else {
      same.top = Math.min(same.top, stem.top);
      same.bottom = Math.max(same.bottom, stem.bottom);
    }
  }
  function addPiece(points, isAlone) {
    if (!points.length) return;
    const { width, height } = measureBox(points);
    if (isAlone || Math.max(width, height) >= smallestRest) pieces.push(points);
  }
}
