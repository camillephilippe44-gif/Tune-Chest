/** Corde de chaque note jouée ensemble, comme la tablature la montre. Calcul seul. */
import { findString, readStringMark } from "../../../../shared/abc/strings.js";
import { getPitch, isSounding, listHeads } from "../abc/notes.js";
import { getNoteText, readNoteAt } from "../abc/score.js";

/** Dans l'ordre du texte, comme `score.head` ; -1 si la note est trop grave. Vide pour un silence. */
export function listHeadStrings(abc, note, strings) {
  const written = readNoteAt(abc, note);
  if (!isSounding(written) || !note.pitches.length) return [];
  const heads = listHeads(written).map(getPitch);
  const sorted = [...heads].sort((a, b) => a - b);
  const midis = [...note.pitches].sort((a, b) => a - b);
  const openString = heads.length > 1 ? null : readStringMark(getNoteText(abc, note));
  return heads.map((pitch) => findString(strings, midis[sorted.indexOf(pitch)], openString));
}
