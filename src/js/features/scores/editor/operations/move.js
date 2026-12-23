/** Déplacer ou copier les notes choisies à un autre endroit de la partition. */
import { getEndSpace } from "../abc/notes.js";
import { getNoteText, listSelectedNotes, replaceText } from "../abc/score.js";
import { regroup } from "./grouping.js";

/** `target` : `{ note, isAfter }`. Rend `null` si les notes ne bougent pas. */
export function moveSelectionTo(score, target, { isCopy }) {
  const { abc, notes, selection } = score;
  if (!target || !selection) return null;
  const selected = abc.slice(selection.start, selection.end);
  const text = selected.trim();
  if (!text) return null;
  const { start } = selection;
  const end = start + selected.trimEnd().length;
  const position = getDropPosition(abc, target);
  if (!isCopy && position >= start && position <= end) return null;

  const count = listSelectedNotes({ notes, selection: { start, end } }).length;
  const source = isCopy ? null : findRemoval(abc, start, end);
  const { abc: changed, dropStart, sourceStart } = move(abc, source, position, ` ${text} `);
  const selectionStart = dropStart + 1;
  const places = [selectionStart, sourceStart].filter((place) => place != null);
  return {
    abc: changed,
    selection: {
      start: selectionStart,
      end: selectionStart + text.length,
      ...(count > 1 && { isRange: true }),
    },
    // De la fin vers le début, pour que les positions restent justes.
    followUps: places.sort((a, b) => b - a).map((place) => (current) => regroup(current, place)),
    message: describeMove(count, isCopy),
  };
}

function getDropPosition(abc, { note, isAfter }) {
  if (!isAfter) return note.textStart;
  return note.end - getEndSpace(getNoteText(abc, note)).length;
}

/** Texte à retirer, avec une seule des deux espaces qui l'entourent. */
function findRemoval(abc, start, end) {
  if (abc[start - 1] === " " && /[ \n]/.test(abc[end] || "")) return { start: start - 1, end };
  return { start, end: abc[end] === " " ? end + 1 : end };
}

function move(abc, source, position, text) {
  if (!source) return { abc: replaceText(abc, position, position, text), dropStart: position };
  const isAfterSource = position >= source.end;
  const dropStart = isAfterSource ? position - (source.end - source.start) : position;
  const shortened = replaceText(abc, source.start, source.end, "");
  const isDroppedBefore = dropStart < source.start;
  return {
    abc: replaceText(shortened, dropStart, dropStart, text),
    dropStart,
    sourceStart: source.start + (isDroppedBefore ? text.length : 0),
  };
}

function describeMove(count, isCopy) {
  const icon = isCopy ? "⧉" : "↔";
  const verb = isCopy ? "copiée" : "déplacée";
  return count > 1 ? `${icon} ${count} notes ${verb}s.` : `${icon} Note ${verb}.`;
}
