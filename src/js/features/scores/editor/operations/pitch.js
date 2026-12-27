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
import {
  getSelectedIndex,
  listSelectedNotes,
  readSelectedNote,
  replaceSelection,
  selectNote,
  warn,
} from "../abc/score.js";
import { setStringMark } from "../../../../shared/abc/strings.js";
import { regroup } from "./grouping.js";
import { keepOtherPitches } from "./keep-pitches.js";

const KEEP_OTHERS = { keepsOthers: true };

/**
 * `change` reçoit la note lue ; il rend la note changée, un avertissement (`warn`), ou rien.
 * `keepsOthers` : les autres notes de la mesure gardent leur hauteur.
 */
export function editNote(score, change, { keepsOthers = false } = {}) {
  if (!score.selection) return null;
  const note = readSelectedNote(score);
  if (!note) return warn("Cet élément n’est pas modifiable ici.");
  const changed = change(note);
  if (!changed || changed.isWarning) return changed;
  return {
    ...replaceSelection(score, writeNote(changed)),
    followUps: keepsOthers ? [regroup, keepOtherPitches(score, changed)] : [regroup],
    isHeard: true,
  };
}

/** Change la note simple ; dans une double note, celle de numéro `head`, ou toutes sans numéro. */
function changeHeads(note, head, change) {
  if (!isChord(note)) return change(note);
  const heads = listHeads(note);
  const isChanged = (index) => head == null || index === head;
  return withHeads(
    note,
    heads.map((one, index) => (isChanged(index) ? change(one) : one)),
  );
}

/** `steps` : nombre de degrés, 7 pour une octave. */
export const moveNote = (score, steps) =>
  editNote(
    score,
    (note) => {
      if (isRest(note)) return warn("C’est un silence : utilise « Note ⇄ silence ».");
      if (!isChord(note)) return withPitch(note, getPitch(note) + steps);
      if (score.head != null) return moveHead(note, score.head, steps);
      return changeHeads(note, null, (one) =>
        withPitch(one, getPitch(one) + steps, one.accidental),
      );
    },
    KEEP_OTHERS,
  );

/** Une des deux notes ; elle saute par-dessus l'autre au lieu de se confondre avec elle. */
function moveHead(note, head, steps) {
  const heads = listHeads(note);
  const others = heads.filter((_, index) => index !== head).map(getPitch);
  let pitch = getPitch(heads[head]) + steps;
  while (others.includes(pitch)) pitch += Math.sign(steps);
  return changeHeads(note, head, (one) => withPitch(one, pitch));
}

export const setAccidental = (score, accidental) =>
  editNote(
    score,
    (note) =>
      isSounding(note)
        ? changeHeads(note, score.head, (one) => ({ ...one, accidental }))
        : warn("Altération : sélectionne une note simple."),
    KEEP_OTHERS,
  );

/**
 * Remplace la note choisie ; si plusieurs le sont, la première, puis la suite reste choisie.
 * `openString` : corde à écrire pour la tablature (shared/abc/strings.js).
 */
export function replacePitch(score, { accidental, pitch, openString }) {
  if (!score.selection) return warn("Touche d’abord la note à remplacer.");
  const change = (note) => {
    const changed = changeHeads(note, score.head ?? 0, (one) => withPitch(one, pitch, accidental));
    return { ...changed, prefix: setStringMark(note.prefix, isChord(note) ? null : openString) };
  };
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
