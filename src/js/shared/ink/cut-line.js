/**
 * Pendant qu'on écrit les accords au stylet, un long trait découpe quand même la mesure. L'appareil
 * peut aussi le lire comme un signe : « | », « l », « 1 »…
 */
import { addStroke, readShape, recutBar } from "../music/drawn-splits.js";

/** Plus court, c'est une lettre : part de la hauteur, moins exigeante dans une grande case. */
const LONG = 0.8;
const LONG_IN_LARGE = 0.65;
const LONGEST_LETTER = 80;
/** Longueur tracée, comparée à la distance entre les deux bouts. */
const STRAIGHT = 1.15;
const LINE_SIGNS = "|lI1!¦";
/** Seul dans la case ; après un accord, « / » annonce une basse. */
const LONELY_SIGNS = `${LINE_SIGNS}/\\`;
const VERTICAL = 0.9;

const getDistance = ([x, y], [otherX, otherY]) => Math.hypot(otherX - x, otherY - y);

/** `points` en pixels ; `height` : hauteur de la case. */
export function isLongLine(points, height) {
  const ends = getDistance(points[0], points[points.length - 1]);
  const drawn = points
    .slice(1)
    .reduce((sum, point, index) => sum + getDistance(points[index], point), 0);
  const shortest = Math.min(height * LONG, Math.max(height * LONG_IN_LARGE, LONGEST_LETTER));
  return ends >= shortest && drawn <= ends * STRAIGHT;
}

/** Vrai si `text` est `before` avec un trait en plus. */
export function hasLineSign(text, before) {
  const [now, known] = [text, before].map((written) => written.replace(/\s/g, ""));
  const signs = known ? LINE_SIGNS : LONELY_SIGNS;
  return [...now].some(
    (sign, index) => signs.includes(sign) && now.slice(0, index) + now.slice(index + 1) === known,
  );
}

/** Découpe la mesure à cette place, de 0 à 1 ; en diagonales, en deux. */
export function cutBarAt(bar, place, options) {
  const x = place * 2 - 1;
  const stroke = options.isSlanted
    ? [
        [-VERTICAL, -VERTICAL],
        [VERTICAL, VERTICAL],
      ]
    : [
        [x, VERTICAL],
        [x, -VERTICAL],
      ];
  const shape = addStroke(bar, stroke, options)?.shape || readShape(bar, options.isTriple);
  return recutBar(bar, shape, options.isTriple);
}
