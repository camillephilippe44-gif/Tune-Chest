/** Ce que fait un trait au stylet : viser une note, tracer une barre de mesure, ou griffonner. */
import { isScribble } from "../../../../shared/music/erased-splits.js";

/** En interlignes : plus petit, c'est la main qui tremble. */
const SCRIBBLE_SIZE = 1.9;
/**
 * Une barre : un grand trait plutôt debout, même penché ou courbé, qui passe par le milieu de la
 * portée ; il peut dépasser autant qu'on veut. Une note tenue peut glisser loin : il faut alors un
 * trait plus grand que la portée.
 */
const BAR = { height: 2.5, heldHeight: 5, lean: 1.2, oneWay: 0.75 };
const MIDDLE = { top: 1.5, bottom: 2.5 };

/**
 * `box` et `staff` en pixels ; `isHeld` : le trait part d'une note. Rend `"scribble"`, `"bar"` ou
 * `"note"`.
 */
export function getStrokeKind(points, box, { top, gap }, { isHeld = false } = {}) {
  if (Math.max(box.width, box.height) >= gap * SCRIBBLE_SIZE && isScribble(points)) {
    return "scribble";
  }
  const isTall =
    box.height >= gap * (isHeld ? BAR.heldHeight : BAR.height) &&
    box.height >= box.width * BAR.lean;
  const isCrossing = box.top <= top + gap * MIDDLE.top && box.bottom >= top + gap * MIDDLE.bottom;
  const travelled = Math.abs(points[points.length - 1][1] - points[0][1]);
  return isTall && isCrossing && travelled >= box.height * BAR.oneWay ? "bar" : "note";
}

/** Là où le trait passe au milieu de la portée. */
export function findCrossing(points, { top, bottom }) {
  const middle = (top + bottom) / 2;
  const getGap = ([, y]) => Math.abs(y - middle);
  return points.reduce((best, point) => (getGap(point) < getGap(best) ? point : best))[0];
}
