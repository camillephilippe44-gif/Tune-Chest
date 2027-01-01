/** Ce que fait un trait au stylet : viser une note, ou griffonner pour effacer. */
import { isScribble } from "../../../../shared/music/erased-splits.js";

/** En interlignes : plus petit, c'est la main qui tremble. */
const SCRIBBLE_SIZE = 1.9;

/** `box` et `gap` en pixels. Rend `"scribble"` ou `"note"`. */
export const getStrokeKind = (points, box, { gap }) =>
  Math.max(box.width, box.height) >= gap * SCRIBBLE_SIZE && isScribble(points)
    ? "scribble"
    : "note";
