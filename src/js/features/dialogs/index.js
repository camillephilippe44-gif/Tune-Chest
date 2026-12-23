/** Questions posées à la personne, et bandeau « Annuler ». */
import { exposeToLegacy } from "../../shared/legacy.js";
import { askText, askYesNo } from "./question.js";
import { isUndoableDeletion } from "./questions.js";
import { showUndoBar } from "./undo-bar.js";
import { mountUndoShortcut, prepareUndo } from "./undo-deletion.js";

/** Rend une promesse. Une suppression qu'on peut annuler est acceptée sans poser la question. */
async function confirmAction(question) {
  if (!isUndoableDeletion(String(question ?? ""))) return askYesNo(question);
  prepareUndo(question);
  return true;
}

exposeToLegacy({
  // Pour les autres écrans, par les ponts js/shared/legacy-*.js.
  Dialogs: { askText, confirmAction, showUndoBar },
  // js/legacy/12-comptes-communaute.js
  cfm: confirmAction,
});

mountUndoShortcut();
