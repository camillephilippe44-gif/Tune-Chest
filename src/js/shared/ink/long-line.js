/**
 * En écrivant les accords, un long trait droit coupe la mesure ; la barre d'un « D » ou d'un « F »
 * touche les traits suivants. Aucun accès à l'écran. Points en pixels.
 */
import { last } from "../lists.js";
import { getBox } from "./chord-reader/clouds.js";

/** Plus court, c'est une lettre : part de la hauteur, moins exigeante dans une grande case. */
const LONG = 0.8;
const LONG_IN_LARGE = 0.65;
const LONGEST_LETTER = 80;
/** Seul dans sa case, un trait plus court coupe aussi : aucun accord ne s'écrit d'un seul trait droit. */
const SHORT = 0.4;
/** Écart permis avec la droite qui joint les deux bouts, et retour en arrière, en part de celle-ci. */
const STRAIGHT = 0.15;
/** Le trait dépasse nettement l'accord d'à côté : ce n'est pas le « / » d'une basse. */
const TALLER = 1.35;
/** Écart permis entre la barre d'une lettre et le reste, en part de la hauteur de la case. */
const TOUCHING = 0.17;
const MIN_TOUCHING = 7;

const measure = ([x, y], [otherX, otherY]) => Math.hypot(otherX - x, otherY - y);

/** `height` : hauteur de la case. */
export function isLongLine(points, height) {
  const shortest = Math.min(height * LONG, Math.max(height * LONG_IN_LARGE, LONGEST_LETTER));
  return getLength(points) >= shortest && isStraight(points);
}

export const isShortLine = (points, height) =>
  getLength(points) >= height * SHORT && isStraight(points);

const getLength = (points) => measure(points[0], last(points));

/** Un vrai stylet tremble un peu et envoie beaucoup de points : leur distance à la droite compte. */
export function isStraight(points) {
  const [[startX, startY], [endX, endY]] = [points[0], last(points)];
  const length = getLength(points);
  if (!length) return false;
  const [across, down] = [(endX - startX) / length, (endY - startY) / length];
  let farthest = 0;
  return points.every(([x, y]) => {
    const along = (x - startX) * across + (y - startY) * down;
    const aside = Math.abs((x - startX) * down - (y - startY) * across);
    farthest = Math.max(farthest, along);
    const back = Math.max(farthest - along, farthest - length);
    return aside <= length * STRAIGHT && back <= length * STRAIGHT;
  });
}

/** Vrai si ce trait dépasse nettement ce qui est déjà écrit. */
export const isTallerThan = (line, strokes) =>
  measure(line[0], last(line)) > getBox(strokes).height * TALLER;

/** Vrai si `points` touche l'un de ces traits droits. */
export function isTouching(points, lines, height) {
  const reach = Math.max(MIN_TOUCHING, height * TOUCHING);
  return lines.some((line) => {
    const ends = [line[0], last(line)];
    if (points.some((point) => getDistance(point, ends) <= reach)) return true;
    return isCrossing([points[0], last(points)], ends);
  });
}

/** Distance d'un point au segment qui joint ces deux bouts. */
function getDistance([x, y], [[startX, startY], [endX, endY]]) {
  const [across, down] = [endX - startX, endY - startY];
  const share = ((x - startX) * across + (y - startY) * down) / (across ** 2 + down ** 2 || 1);
  const along = Math.max(0, Math.min(1, share));
  return Math.hypot(x - startX - across * along, y - startY - down * along);
}

/** Un trait très rapide n'envoie que deux points : ils peuvent être de part et d'autre. */
function isCrossing([start, end], [from, to]) {
  const side = ([x, y], [startX, startY], [endX, endY]) =>
    Math.sign((endX - startX) * (y - startY) - (endY - startY) * (x - startX));
  return (
    side(start, from, to) * side(end, from, to) < 0 &&
    side(from, start, end) * side(to, start, end) < 0
  );
}
