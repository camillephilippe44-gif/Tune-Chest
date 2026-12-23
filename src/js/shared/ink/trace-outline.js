/**
 * Contour d'un trait au stylet, en écriture SVG : plus épais quand on appuie, aminci aux deux
 * bouts. Aucun accès à l'écran.
 */
const NORMAL_WIDTH = 3;
const LIGHTEST = 0.55;
const PRESSURE_EFFECT = 0.9;
/** Amincissement sur les trois premiers et les trois derniers points. */
const TIP = 0.35;
const TIP_LENGTH = 3;
const SHORTEST_WITH_TIPS = 5;
const MIN_RADIUS = 0.35;

const write = (...numbers) => numbers.map((number) => number.toFixed(1)).join(" ");

/** `trace` : `{ p: [[x, y, pression]], w: épaisseur }`. */
export function drawTraceOutline({ p: points, w: width = NORMAL_WIDTH }) {
  if (!points.length) return "";
  const radii = points.map((_, index) => getRadius(points, index, width));
  if (points.length < 3) return drawDot(points[0], radii[0]);

  const sides = points.map((_, index) => getSides(points, index, radii[index]));
  const left = sides.map((side) => side.left);
  const right = sides.map((side) => side.right).reverse();
  const [startRadius] = radii;
  const endRadius = radii[radii.length - 1];
  const start = `M${write(...left[0])}${drawCurve(left)}`;
  const end = `A${write(endRadius, endRadius)} 0 0 1 ${write(...right[0])}${drawCurve(right)}`;
  return `${start} ${end} A${write(startRadius, startRadius)} 0 0 1 ${write(...left[0])}Z`;
}

function getRadius(points, index, width) {
  const pressure = points[index][2];
  const force = pressure == null ? 1 : LIGHTEST + pressure * PRESSURE_EFFECT;
  const toNearestTip = Math.min(index, points.length - 1 - index);
  const tip = Math.min(1, TIP + ((1 - TIP) * toNearestTip) / TIP_LENGTH);
  const thinning = points.length >= SHORTEST_WITH_TIPS ? tip : 1;
  return Math.max(MIN_RADIUS, (width / 2) * force * thinning);
}

function drawDot([x, y], radius) {
  const arc = `a${radius} ${radius} 0 1 0`;
  return `M${x - radius} ${y}${arc} ${2 * radius} 0${arc} ${-2 * radius} 0Z`;
}

/** Points de chaque côté du trait, à la distance `radius`. */
function getSides(points, index, radius) {
  const [x, y] = points[index];
  const before = points[Math.max(0, index - 1)];
  const after = points[Math.min(points.length - 1, index + 1)];
  const across = after[0] - before[0];
  const down = after[1] - before[1];
  const length = Math.hypot(across, down) || 1;
  const shiftX = (-down / length) * radius;
  const shiftY = (across / length) * radius;
  return { left: [x + shiftX, y + shiftY], right: [x - shiftX, y - shiftY] };
}

function drawCurve(points) {
  const curves = points.slice(1, -1).map(([x, y], index) => {
    const [nextX, nextY] = points[index + 2];
    return ` Q${write(x, y)} ${write((x + nextX) / 2, (y + nextY) / 2)}`;
  });
  return `${curves.join("")} L${write(...points[points.length - 1])}`;
}
