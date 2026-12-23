/** Copier et coller des notes. Copie : `{ s: texte ABC, n: nombre de notes, bar: mesure entière }`. */
import { findBar, getSelectedIndex, listSelectedNotes, replaceText, warn } from "../abc/score.js";

const BAR_LINE = /^\s*(\|\]|::|:\||\|:|\|\||\[\||\|)/;

/** Rend `null` s'il n'y a rien à copier. */
export function copySelection(score) {
  const { abc, selection } = score;
  const text = selection ? abc.slice(selection.start, selection.end).trim() : "";
  if (!text) return null;
  return { s: text, n: listSelectedNotes(score).length, bar: Boolean(selection.isBar) };
}

/** `place` : `after` (après la sélection), `replace` (à sa place) ou `end` (à la fin). */
export function pasteNotes(score, copied, place) {
  const { abc, notes, selection } = score;
  if (!copied?.s) return warn("Rien à coller : copie d’abord des notes (📋 Copier).");
  if (place !== "end" && !selection) return warn("Touche d’abord une note.");
  if (place !== "end" && !notes.length) return null;
  if (place === "replace") {
    const { start, end } = selection;
    return createResult(abc, { start, end }, ["", copied.s, ""], "à la place de la sélection.");
  }
  const message = place === "end" ? "à la fin de la partition." : "après la sélection.";
  if (place === "end" || copied.bar || selection.isBar) {
    return pasteBars(score, copied.s, place, message);
  }
  return createResult(
    abc,
    { start: selection.end, end: selection.end },
    [" ", copied.s, ""],
    message,
  );
}

function createResult(abc, { start, end }, [before, text, after], message) {
  const textStart = start + before.length;
  return {
    abc: replaceText(abc, start, end, before + text + after),
    selection: { start: textStart, end: textStart + text.length, isRange: true },
    message: `📥 Collé ${message}`,
  };
}

/** Des mesures entières se collent après la barre qui suit. */
function pasteBars(score, text, place, message) {
  const { abc, notes } = score;
  const barEnd = place === "end" ? notes.length - 1 : findBar(score, getSelectedIndex(score)).last;
  const end = notes.length ? notes[barEnd].end : abc.length;
  const [space = "", barLine] = BAR_LINE.exec(abc.slice(end)) || [];
  const isOpenBar = barLine && !/[\][]/.test(barLine) && barLine !== "|:";
  if (!isOpenBar) return createResult(abc, { start: end, end }, [" | ", text, ""], message);
  const start = end + space.length;
  const closingBar = barLine.includes(":") ? "|" : barLine;
  return createResult(abc, { start, end: start }, [" ", text, ` ${closingBar}`], message);
}
