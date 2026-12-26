/** Changer la hauteur de la note choisie. */
import {
  isChord,
  isRest,
  isSounding,
  getPitch,
  listHeads,
  withHeads,
  withPitch,
  writeNote,
} from "../abc/notes.js";
import { readPitch, writePitch } from "../../../../shared/abc/pitches.js";
import {
  getSelectedIndex,
  listSelectedNotes,
  readSelectedNote,
  replaceSelection,
  selectNote,
  warn,
} from "../abc/score.js";
import { regroup } from "./grouping.js";

const CHORD_NOTE = /([\^_=]*)([A-Ga-g])([',]*)/g;

/** `change` reçoit la note lue ; il rend la note changée, un avertissement (`warn`), ou rien. */
export function editNote(score, change) {
  if (!score.selection) return null;
  const note = readSelectedNote(score);
  if (!note) return warn("Cet élément n’est pas modifiable ici.");
  const changed = change(note);
  if (!changed || changed.isWarning) return changed;
  return {
    ...replaceSelection(score, writeNote(changed)),
    followUps: [regroup],
    isHeard: true,
  };
}

/** Change la note simple, ou la principale d'une double note. */
function changeMain(note, change) {
  if (!isChord(note)) return change(note);
  const [main, ...others] = listHeads(note);
  return withHeads(note, [change(main), ...others]);
}

/** `steps` : nombre de degrés, 7 pour une octave. */
export const moveNote = (score, steps) =>
  editNote(score, (note) => {
    if (isChord(note)) return { ...note, chord: moveChord(note.chord, steps) };
    if (isRest(note)) return warn("C’est un silence : utilise « Note ⇄ silence ».");
    return withPitch(note, getPitch(note) + steps);
  });
const moveChord = (chord, steps) =>
  chord.replace(
    CHORD_NOTE,
    (_, accidental, letter, octave) => accidental + writePitch(readPitch(letter, octave) + steps),
  );

export const setAccidental = (score, accidental) =>
  editNote(score, (note) =>
    isSounding(note)
      ? changeMain(note, (main) => ({ ...main, accidental }))
      : warn("Altération : sélectionne une note simple."),
  );

/** Remplace la note choisie ; si plusieurs le sont, la première, puis la suite reste choisie. */
export function replacePitch(score, { accidental, pitch }) {
  if (!score.selection) return warn("Touche d’abord la note à remplacer.");
  const change = (note) => changeMain(note, (main) => withPitch(main, pitch, accidental));
  if (!score.selection.isRange) return editNote(score, change);

  const selected = listSelectedNotes(score);
  if (!selected.length) return null;
  const result = editNote({ ...score, selection: selectNote(selected[0]) }, change);
  const remaining = selected.length - 1;
  if (!remaining) return result;
  const first = getSelectedIndex({ ...score, selection: selectNote(selected[0]) }) + 1;
  return {
    ...result,
    selectNotes: [first, first + remaining - 1],
    message:
      remaining === 1 ? "Encore 1 note à remplacer." : `Encore ${remaining} notes à remplacer.`,
  };
}
