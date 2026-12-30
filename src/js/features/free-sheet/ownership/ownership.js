/** Au-dessus de la feuille, dans un groupe : à qui elle est, et ce qu'on peut en faire. */
import { createSheetChoice } from "../sheet-choice.js";
import { render } from "../templates.js";

/** `reopen` : de la fenêtre. `null` s'il n'y a rien à dire. */
export function createOwnership(id, { shared, band }, { isEditing, selection, inkMode }, reopen) {
  if (!isEditing) return createSheetChoice(id, reopen);
  // Un groupe que je n'ai partagé avec personne : rien à préciser.
  return shared && band.sh && !selection && !inkMode ? render("writing-note").refs.note : null;
}
