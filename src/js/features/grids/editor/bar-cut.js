/** Ce qu'il faut savoir d'une mesure pour la découper au stylet (shared/ink/bar-cutter.js). */
import { isCounterclockwise } from "../drawing/diagonal-bar.js";
import { countBeats } from "../model/diagonals.js";
import { settings } from "../settings.js";

export const describeBarCut = (editor, index) => ({
  key: index,
  bar: editor.getBarAt(index),
  isTriple: countBeats(editor.grid.ts) === 3,
  isCounterclockwise: isCounterclockwise(),
  isSlanted: settings.isDiagonal,
});
