/** Liaison d'expression, de la note choisie à la suivante : `(AB)`. */
import { applyEdits, getSelectedIndex, replaceText, warn } from "../abc/score.js";

export function toggleSlur(score) {
  const { abc, notes, selection } = score;
  if (!selection) return null;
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
    message: "Liaison d’expression jusqu’à la note suivante.",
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
