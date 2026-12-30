/** Au-dessus de la feuille, dans un groupe : à qui elle est, et ce qu'on peut en faire. */
import { createSheetChoice } from "../sheet-choice.js";
import { render } from "../templates.js";
import { createProposalBanner } from "./proposals.js";
import { describeWriting } from "./sheet-names.js";

/** `actions` : `{ reopen, close }`, de la fenêtre. `null` s'il n'y a rien à dire. */
export function createOwnership(id, subject, { isEditing, selection, inkMode }, actions) {
  if (isEditing) return selection || inkMode ? null : createWritingNote(subject);
  if (subject.proposal) return createProposalBanner(id, subject, actions);
  return createSheetChoice(id, actions.reopen);
}

function createWritingNote(subject) {
  const { note } = render("writing-note").refs;
  note.textContent = describeWriting(subject);
  return note.textContent ? note : null;
}
