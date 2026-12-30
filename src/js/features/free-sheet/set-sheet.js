/** Grille d'un set entier, à lire : les accords suivent mon capo sur chaque morceau. */
import { getCommonCapo } from "../../shared/capo/capos.js";
import { describeSetShift, findOwners, getSetShift } from "./set-capos.js";
import { takePieces } from "./pieces.js";
import { createSheet } from "./sheet-view.js";
import { render } from "./templates.js";

/** `parts` : les morceaux du set (js/bridges/band.js) ; `pieces` : parties à montrer (pieces.js). */
export function createSetSheet(sheet, parts, pieces = []) {
  const elements = sheet.e || [];
  const content = createSheet(takePieces(sheet, pieces), getSetShift(parts, elements));
  if (getCommonCapo(parts) !== null || findOwners(parts, elements)) return content;
  const { content: note, refs } = render("capo-note");
  refs.note.textContent = describeSetShift(parts, elements);
  content.prepend(note);
  return content;
}
