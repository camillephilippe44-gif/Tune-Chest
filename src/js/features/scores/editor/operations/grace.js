/**
 * Cut et tap : petite note d'agrément au-dessus ou en dessous. Elle est jouée juste avant la note
 * suivante, mais dessinée rattachée à la note choisie : `(B {c})A`. Sans note suivante, elle est
 * placée avant la note choisie.
 */
import {
  getEndSpace,
  getPitch,
  getStartSpace,
  isSounding,
  listHeads,
  readNote,
  writeNote,
} from "../abc/notes.js";
import { writePitch } from "../../../../shared/abc/pitches.js";
import { applyEdits, getNoteText, getSelectedIndex, readSelectedNote } from "../abc/score.js";
import { editNote } from "./pitch.js";

const GRACE_NOTES = /\{[^}]*\}/g;
const ATTACHED_GRACE = /^(\s*)\{[^}]*\}\)(\s*)/;
const KINDS = {
  cut: { name: "Cut", steps: 2 },
  tap: { name: "Tap", steps: -1 },
};
const REMOVED = "Note d’agrément retirée.";

/** `kind` : `cut` ou `tap`. */
export function toggleGrace(score, kind) {
  if (!score.selection) return null;
  const { abc, notes, selection } = score;
  const index = getSelectedIndex(score);
  const next = notes[index + 1];
  if (!next || selection.isRange) return toggleBeforeNote(score, kind);

  const text = getNoteText(abc, next);
  if (ATTACHED_GRACE.test(text)) return detachGrace(score, index);
  const nextNote = readNote(text.trimStart());
  if (!isSounding(nextNote)) return toggleBeforeNote(score, kind);
  if (hasGrace(nextNote)) {
    const changed = getStartSpace(text) + writeNote(removeGrace(nextNote));
    return {
      abc: applyEdits(abc, [{ ...next, text: changed }]),
      selection,
      message: REMOVED,
    };
  }
  return attachGrace(score, index, writeGrace(nextNote, kind), KINDS[kind].name);
}

const hasGrace = ({ prefix }) => prefix.search(GRACE_NOTES) >= 0;
const removeGrace = (note) => ({ ...note, prefix: note.prefix.replace(GRACE_NOTES, "") });
/** Petite note à écrire devant une note de cette hauteur. */
export const writeGraceBefore = (pitch, kind) => `{${writePitch(pitch + KINDS[kind].steps)}}`;
const writeGrace = (note, kind) => writeGraceBefore(getPitch(listHeads(note)[0]), kind);

function toggleBeforeNote(score, kind) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return null;
  const isMarked = hasGrace(note);
  const changed = isMarked
    ? removeGrace(note)
    : { ...note, prefix: note.prefix + writeGrace(note, kind) };
  return {
    ...editNote(score, () => changed),
    message: isMarked ? REMOVED : `${KINDS[kind].name} ajouté (petite note avant la note).`,
  };
}

function attachGrace({ abc, notes }, index, grace, name) {
  const text = getNoteText(abc, notes[index]);
  const nextText = getNoteText(abc, notes[index + 1]);
  const space = getEndSpace(text) ? " " : "";
  return changeBoth(abc, notes, index, {
    text: `${getStartSpace(text)}(${text.trim()} `,
    nextText: `${getStartSpace(nextText)}${grace})${space}${nextText.trimStart()}`,
    message: `${name} ajouté après la note.`,
  });
}

function detachGrace({ abc, notes }, index) {
  const text = getNoteText(abc, notes[index]);
  const nextText = getNoteText(abc, notes[index + 1]);
  const [, , space] = ATTACHED_GRACE.exec(nextText);
  return changeBoth(abc, notes, index, {
    text: text.replace(/^(\s*)\(/, "$1").trimEnd() + (space ? " " : ""),
    nextText: nextText.replace(ATTACHED_GRACE, "$1"),
    message: REMOVED,
  });
}

function changeBoth(abc, notes, index, { text, nextText, message }) {
  const edits = [
    { ...notes[index], text },
    { ...notes[index + 1], text: nextText },
  ];
  return { abc: applyEdits(abc, edits), selection: null, selectNotes: [index, index], message };
}
