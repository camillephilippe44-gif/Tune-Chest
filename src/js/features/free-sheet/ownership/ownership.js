/** Au-dessus de la feuille, dans un groupe : à qui elle est, et ce qu'on peut en faire. */
import { createGridBar } from "../../../bridges/sheet.js";
import { createSheetChoice } from "../sheet-choice.js";
import { render } from "../templates.js";

/** Un morceau montre toutes ses grilles ; un set ou une chanson du groupe, celles des musiciens. */
export function createTop(id, subject, state, { reopen, close }) {
  const { ownTune, version: index } = subject;
  if (!ownTune) return createOwnership(id, subject, state, reopen);
  const { isEditing, selection, span, inkMode } = state;
  if (selection || span || inkMode) return null;
  const { refs } = render("tune-grids");
  const actions = {
    onChoose: (version) => reopen({ version, isEditing }),
    onLeave: close,
  };
  refs.bar.append(createGridBar(ownTune, { isFree: true, index }, actions));
  return refs.bar;
}

/** `reopen` : de la fenêtre. `null` s'il n'y a rien à dire. */
function createOwnership(id, { shared, band }, { isEditing, selection, inkMode }, reopen) {
  if (!isEditing) return createSheetChoice(id, reopen);
  // Un groupe que je n'ai partagé avec personne : rien à préciser.
  return shared && band.sh && !selection && !inkMode ? render("writing-note").refs.note : null;
}
