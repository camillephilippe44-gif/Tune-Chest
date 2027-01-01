/**
 * Lit une seule note écrite à la main : sa place, et si elle est pleine ou vide. Chaque trait est une
 * note : il n'y a rien d'autre à deviner. Aucun accès à l'écran. Tout se mesure en interlignes : y
 * vaut 0 sur la ligne du haut de la portée et 4 sur celle du bas.
 */
import { cutStrokes, getLength, measureBox, spread } from "./pieces.js";

/** Plus grand, ce n'est pas une note : une queue, une barre, un trait parti trop loin. */
const WIDEST = 3.2;
const HIGHEST = 2.4;
/** Plus petit, un rond ne peut pas être vide : c'est un point posé. */
const SMALLEST_RING = 0.5;
/** Un rond vide fait presque le tour de son centre, en parts de tour, et n'y passe pas. */
const SECTORS = 12;
const RING_SECTORS = 9;
const CENTER = 0.5;
const CENTER_INK = 0.08;
/** Autant de tours, c'est une note qu'on noircit en tournant. */
const FILLING_TURNS = 1.85;

/** `strokes` : traits d'une même note. Rend `{ x, y, isFilled, size }`, ou `null`. */
export function readHead(strokes) {
  const points = strokes.flatMap(spread);
  const head = isTooBig(measureBox(points)) ? cutStem(strokes) : points;
  if (!head) return null;
  const box = measureBox(head);
  if (isTooBig(box)) return null;
  return {
    x: box.x,
    y: (box.y + getMean(head, 1)) / 2,
    isFilled: !isRing(head, box),
    size: Math.max(box.width, box.height),
  };
}

const isTooBig = ({ width, height }) => width > WIDEST || height > HIGHEST;
const getMean = (points, axis) =>
  points.reduce((sum, point) => sum + point[axis], 0) / points.length;

/** Une queue tracée avec le rond, par habitude, ne compte pas. */
function cutStem(strokes) {
  const { stems, pieces } = cutStrokes(strokes);
  if (!stems.length || !pieces.length) return null;
  return pieces.reduce((best, piece) => (piece.length > best.length ? piece : best));
}

function isRing(points, { x, y, width, height }) {
  if (Math.max(width, height) < SMALLEST_RING || !width || !height) return false;
  const sectors = new Set();
  let inside = 0;
  for (const [pointX, pointY] of points) {
    const across = (pointX - x) / (width / 2);
    const down = (pointY - y) / (height / 2);
    if (Math.hypot(across, down) < CENTER) inside++;
    const turn = Math.atan2(down, across) / (2 * Math.PI) + 1 / 2;
    sectors.add(Math.floor(turn * SECTORS) % SECTORS);
  }
  const turns = getLength(points) / ((Math.PI * (width + height)) / 2);
  return (
    sectors.size >= RING_SECTORS && inside <= points.length * CENTER_INK && turns < FILLING_TURNS
  );
}
