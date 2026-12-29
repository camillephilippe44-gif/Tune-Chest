/** Liaison d'expression, de la note choisie à la suivante : `(AB)`. */
import { applyEdits, getSelectedIndex, replaceText, warn } from "../abc/score.js";

const HELP =
  "Liaison d’expression : deux notes différentes, jouées liées, dans le même souffle ou coup " +
  "d’archet. Touche d’abord la première des deux.";

export function toggleSlur(score) {
  const { abc, notes, selection } = score;
  if (!selection || selection.isRange) return warn(HELP);
  const { start } = selection;
  if (/^\((?!\d)/.test(abc.slice(start, selection.end))) return removeSlur(abc, selection);
  const next = notes[getSelectedIndex(score) + 1];
  if (!next) return warn("Il faut une note après celle-ci.");
  return {
    abc: applyEdits(abc, [
      { start, end: start, text: "(" },
      { start: next.textEnd, end: next.textEnd, text: ")" },
    ]),
    selection,
    message: "Liaison d’expression : cette note et la suivante sont jouées liées.",
  };
}

function removeSlur(abc, selection) {
  const opened = replaceText(abc, selection.start, selection.start + 1, "");
  const end = opened.indexOf(")", selection.start);
  return {
    abc: end < 0 ? opened : replaceText(opened, end, end + 1, ""),
    selection,
    message: "Liaison d’expression retirée.",
  };
}
