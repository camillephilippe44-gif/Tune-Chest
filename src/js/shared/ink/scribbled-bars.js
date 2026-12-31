/** Griffonner sur plusieurs mesures à la fois les vide toutes. */
import { isScribble } from "../music/erased-splits.js";

const BAR = ".grid-bar[data-bar]";
const STEP = 6;
/** Part de la largeur rayée, pour que la mesure compte. */
const WIDE = 0.5;
/** Assez haut dans la case, ou bien en son milieu : déborder sur la ligne d'à côté ne vide rien. */
const TALL = 0.4;
const MIDDLE = [0.25, 0.75];

/** Mesures rayées ensemble, au moins deux ; sinon `[]`. `points` en pixels. */
export function findScribbledBars(container, points) {
  if (!isScribble(points)) return [];
  const spread = spreadPoints(points);
  const cells = [...container.querySelectorAll(BAR)].filter((cell) =>
    isCovered(cell.getBoundingClientRect(), spread),
  );
  return cells.length > 1 ? cells : [];
}

export function isCovered({ left, top, width, height }, points) {
  const inside = points
    .map(([x, y]) => [(x - left) / width, (y - top) / height])
    .filter((point) => point.every((share) => share >= 0 && share <= 1));
  if (!inside.length) return false;
  const [across, down] = [0, 1].map((axis) => inside.map((point) => point[axis]));
  const getSpan = (values) => Math.max(...values) - Math.min(...values);
  const middle = down.reduce((sum, share) => sum + share, 0) / down.length;
  const isCentered = middle > MIDDLE[0] && middle < MIDDLE[1];
  return getSpan(across) >= WIDE && (getSpan(down) >= TALL || isCentered);
}

/** Un trait rapide envoie peu de points. */
export function spreadPoints(points) {
  return points.flatMap(([x, y], index) => {
    const [nextX, nextY] = points[index + 1] || [x, y];
    const count = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / STEP));
    return Array.from({ length: count }, (_, step) => [
      x + ((nextX - x) * step) / count,
      y + ((nextY - y) * step) / count,
    ]);
  });
}
