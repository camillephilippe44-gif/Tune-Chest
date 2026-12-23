/**
 * Points d'un trait au stylet : `[x, y]`, ou `[x, y, pression]`. Aucun accès à l'écran.
 * L'unité dépend de la page : la largeur de l'élément qui porte le trait vaut `units`.
 */
import { last } from "../lists.js";

const SMOOTHING = 0.6;
const ERASER_RADIUS = 11;

export function toTracePoint({ clientX, clientY, pointerType, pressure }, box, units) {
  const toUnits = (distance) => Number(((distance / box.width) * units).toFixed(1));
  const point = [toUnits(clientX - box.left), toUnits(clientY - box.top)];
  if (pointerType === "pen" && pressure > 0) point.push(Number(pressure.toFixed(2)));
  return point;
}

const measure = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Adoucit le trait, et ignore les points trop proches. */
export function addPoint(points, [x, y, ...pressure], minStep) {
  const previous = last(points);
  const smooth = (value, from) => Number((from + (value - from) * SMOOTHING).toFixed(1));
  const point = [smooth(x, previous[0]), smooth(y, previous[1]), ...pressure];
  if (measure(point, previous) >= minStep) points.push(point);
}

/** Le trait finit là où le stylet s'est levé. */
export function addLastPoint(points, point, minStep) {
  const previous = last(points);
  if (measure(point, previous) < minStep) return;
  if (point[2] == null && previous[2] != null) point.push(previous[2]);
  points.push(point);
}

/** La gomme touche-t-elle le trait ? `scaleX`, `scaleY` : taille à l'écran d'une unité. */
export const isTouching = (points, { clientX, clientY }, { left, top, scaleX, scaleY }) =>
  points.some(([x, y]) => {
    const across = left + x * scaleX - clientX;
    const down = top + y * scaleY - clientY;
    return Math.hypot(across, down) < ERASER_RADIUS;
  });
