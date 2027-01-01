/** Ce que fait un trait au stylet : viser une note, tracer une barre de mesure, ou griffonner. */
import { isScribble } from "../../../../shared/music/erased-splits.js";

/** En interlignes : plus petit, c'est la main qui tremble. */
const SCRIBBLE_SIZE = 1.9;
/** Une barre traverse la portée, de la première à la dernière ligne ou presque. */
const BAR = { height: 3, width: 1.4, slip: 0.9 };
const STAFF_HEIGHT = 4;

/** `box` et `staff` en pixels. Rend `"scribble"`, `"bar"` ou `"note"`. */
export function getStrokeKind(points, box, { top, gap }) {
  if (Math.max(box.width, box.height) >= gap * SCRIBBLE_SIZE && isScribble(points)) {
    return "scribble";
  }
  const isCrossing =
    box.top <= top + gap * BAR.slip && box.bottom >= top + gap * (STAFF_HEIGHT - BAR.slip);
  const isStraight = box.width <= gap * BAR.width && box.height >= gap * BAR.height;
  return isCrossing && isStraight ? "bar" : "note";
}
