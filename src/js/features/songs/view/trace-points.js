/** Points d'un trait au stylet, en centièmes de la taille du texte. Aucun accès à l'écran. */
const SMOOTHING = 0.6;
const MIN_STEP = 150;
const MIN_LAST_STEP = 3;
const ERASER_RADIUS = 11;

/** `[x, y]`, ou `[x, y, pression]` avec un stylet. */
export function toTracePoint({ clientX, clientY, pointerType, pressure }, { left, top, width }) {
  const toUnits = (distance) => Number(((distance / width) * 100).toFixed(1));
  const point = [toUnits(clientX - left), toUnits(clientY - top)];
  if (pointerType === "pen" && pressure > 0) point.push(Number(pressure.toFixed(2)));
  return point;
}

const measure = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Adoucit le trait, et ignore les points trop proches. */
export function addPoint(points, [x, y, ...pressure], textSize) {
  const last = points.at(-1);
  const smooth = (value, previous) =>
    Number((previous + (value - previous) * SMOOTHING).toFixed(1));
  const point = [smooth(x, last[0]), smooth(y, last[1]), ...pressure];
  if (measure(point, last) >= MIN_STEP / textSize) points.push(point);
}

/** Le trait finit là où le stylet s'est levé. */
export function addLastPoint(points, point) {
  const last = points.at(-1);
  if (measure(point, last) < MIN_LAST_STEP) return;
  if (point[2] == null && last[2] != null) point.push(last[2]);
  points.push(point);
}

export const isTouching = (points, { clientX, clientY }, { left, top, width }) =>
  points.some(([x, y]) => {
    const across = left + (x / 100) * width - clientX;
    const down = top + (y / 100) * width - clientY;
    return Math.hypot(across, down) < ERASER_RADIUS;
  });
