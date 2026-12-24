/**
 * Copier et coller des notes. Copie : `{ s: texte ABC, n: nombre de notes, bar: mesure entière,
 * notes: [{ text, space: ce qui la sépare de la suivante }] }` ; `notes` manque dans une copie faite
 * avant la 6.10.1.
 */
import { hasBarLine } from "../abc/notes.js";
import { findBar, getSelectedIndex, listSelectedNotes, replaceText, warn } from "../abc/score.js";

const BAR_LINE = /^\s*(\|\]|::|:\||\|:|\|\||\[\||\|)/;

/** Rend `null` s'il n'y a rien à copier. */
export function copySelection(score) {
  const { abc, selection } = score;
  const text = selection ? abc.slice(selection.start, selection.end).trim() : "";
  if (!text) return null;
  const selected = listSelectedNotes(score);
  const notes = selected.map(({ textStart, textEnd }, index) => ({
    text: abc.slice(textStart, textEnd),
    space: abc.slice(textEnd, selected[index + 1]?.textStart ?? textEnd),
  }));
  return { s: text, n: selected.length, bar: Boolean(selection.isBar), notes };
}

/** `place` : `replace` (à la place des notes), `after` (après la sélection) ou `end` (à la fin). */
export function pasteNotes(score, copied, place) {
  const { abc, notes, selection } = score;
  if (!copied?.s) return warn("Rien à coller : copie d’abord des notes (📋 Copier).");
  if (place !== "end" && !selection) return warn("Touche d’abord une note.");
  if (place !== "end" && !notes.length) return null;
  if (place === "replace") return replaceNotes(score, copied);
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

/**
 * Une seule note choisie : la copie prend sa place et celle des suivantes, autant qu'il y a de notes
 * copiées. Plusieurs notes choisies : exactement celles-là.
 */
function replaceNotes(score, copied) {
  const { abc, notes, selection } = score;
  const selected = listSelectedNotes(score);
  if (selection.isRange && selected.length !== copied.n) {
    return createResult(abc, selection, ["", copied.s, ""], "à la place de la sélection.");
  }
  const first = getSelectedIndex(score);
  const replaced = notes.slice(first, first + copied.n);
  const { textStart: start } = replaced[0];
  const { textEnd: end } = replaced[replaced.length - 1];
  const text = copied.notes ? writeOver(abc, replaced, copied.notes) : copied.s;
  return createResult(abc, { start, end }, ["", text, ""], writeReplacedCount(copied.n));
}
const writeReplacedCount = (count) =>
  count > 1 ? `à la place de ${count} notes.` : "à la place de la note.";

/** Les notes changent, les barres de mesure restent ; les notes en trop s'ajoutent à la fin. */
function writeOver(abc, replaced, copiedNotes) {
  return copiedNotes
    .map(({ text, space }, index) => {
      if (index === copiedNotes.length - 1) return text;
      if (index >= replaced.length - 1) return text + space;
      const current = abc.slice(replaced[index].textEnd, replaced[index + 1].textStart);
      if (hasBarLine(current) || current.includes("\n")) return text + current;
      return text + (hasBarLine(space) ? " " : space);
    })
    .join("");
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
