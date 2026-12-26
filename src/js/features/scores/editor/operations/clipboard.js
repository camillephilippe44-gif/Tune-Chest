/**
 * Copier et coller des notes. Copie : `{ s: texte ABC, n: nombre de notes, bar: mesure entière, unit,
 * notes: [{ text, space: ce qui la sépare de la suivante, length }] }`. `unit` manque dans une copie
 * gardée d'une version avant la 6.10.1.
 */
import { getUnit, scaleLength } from "../../../../shared/abc/lengths.js";
import { readNote, writeNote } from "../abc/notes.js";
import { findBar, getSelectedIndex, listSelectedNotes, replaceText, warn } from "../abc/score.js";
import { pasteOver } from "./paste-over.js";

const BAR_LINE = /^\s*(\|\]|::|:\||\|:|\|\||\[\||\|)/;

/** Rend `null` s'il n'y a rien à copier. */
export function copySelection(score) {
  const { abc, selection } = score;
  const text = selection ? abc.slice(selection.start, selection.end).trim() : "";
  if (!text) return null;
  const selected = listSelectedNotes(score);
  const notes = selected.map(({ textStart, textEnd, length }, index) => ({
    text: abc.slice(textStart, textEnd),
    space: abc.slice(textEnd, selected[index + 1]?.textStart ?? textEnd),
    length,
  }));
  return { s: text, n: selected.length, bar: Boolean(selection.isBar), unit: getUnit(abc), notes };
}

/** `place` : `replace` (à la place des notes), `after` (après la sélection) ou `end` (à la fin). */
export function pasteNotes(score, lastCopied, place) {
  const { abc, notes, selection } = score;
  if (!lastCopied?.s) return warn("Rien à coller : copie d’abord des notes (📋 Copier).");
  if (place !== "end" && !selection) return warn("Touche d’abord une note.");
  if (place !== "end" && !notes.length) return null;
  const copied = lastCopied.unit ? adaptUnit(lastCopied, abc) : lastCopied;
  if (place === "replace") {
    if (copied.unit) return pasteOver(score, copied);
    return createResult(abc, selection, ["", copied.s, ""], "à la place de la sélection.");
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

/** Récrit la copie quand elle vient d'une partition dont la durée de référence (`L:`) est autre. */
function adaptUnit(copied, abc) {
  const [numerator, denominator] = getUnit(abc);
  const [copiedNumerator, copiedDenominator] = copied.unit;
  const change = [copiedNumerator * denominator, copiedDenominator * numerator];
  if (change[0] === change[1]) return copied;
  const notes = copied.notes.map((copiedNote) => {
    const note = readNote(copiedNote.text);
    const text = note && writeNote({ ...note, length: scaleLength(note.length, ...change) });
    return { ...copiedNote, text: text || copiedNote.text };
  });
  return { ...copied, notes, s: notes.map(({ text, space }) => text + space).join("") };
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
