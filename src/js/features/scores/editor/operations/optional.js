/** Met les notes choisies entre parenthèses, ou enlève les parenthèses. */
import { addOptional, isOptional, removeOptional } from "../../../../shared/abc/optional-notes.js";
import { isRest, readNote, writeNote } from "../abc/notes.js";
import { applyEdits, listSelectedNotes, warn } from "../abc/score.js";

export function toggleOptional(score) {
  const { abc, selection } = score;
  if (!selection) return warn("Touche d’abord une note.");
  const written = listSelectedNotes(score)
    .map(({ textStart: start, textEnd: end }) => ({ start, end, text: abc.slice(start, end) }))
    .map((place) => ({ ...place, note: readNote(place.text) }))
    .filter(({ note }) => note);
  if (written.every(({ note }) => isRest(note))) return warn("Choisis au moins une note.");

  const isRemoved = written.every(({ text }) => isOptional(text));
  const change = isRemoved ? removeOptional : addOptional;
  const edits = written.map(({ start, end, note }) => ({
    start,
    end,
    text: writeNote({ ...note, prefix: change(note.prefix) }),
  }));
  const changed = applyEdits(abc, edits);
  return {
    abc: changed,
    selection: { ...selection, end: selection.end + changed.length - abc.length },
    message: describe(isRemoved, written.length),
  };
}

function describe(isRemoved, count) {
  if (isRemoved) return "Parenthèses retirées.";
  return count > 1
    ? "Notes entre parenthèses : on peut ne pas les jouer."
    : "Note entre parenthèses : on peut ne pas la jouer.";
}
