/**
 * Double note : deux notes jouées ensemble. `score.head` est le numéro de celle qui est choisie, dans
 * l'ordre du texte, ou `null` pour les deux.
 */
import { getPitch, isChord, isSounding, listHeads, withHeads, withPitch } from "../abc/notes.js";
import { readSelectedNote, warn } from "../abc/score.js";
import { editNote } from "./pitch.js";

/** Écart de la note proposée au départ, en degrés : une tierce. */
const FIRST_STEPS = 2;

/** Ajoute une deuxième note, tout de suite choisie, ou l'enlève si elle y est déjà. */
export function toggleDouble(score) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return warn("Touche d’abord une note.");
  const [main] = listHeads(note);
  if (isChord(note)) {
    return {
      ...editNote(score, () => withHeads(note, [main])),
      head: null,
      message: "Double note retirée.",
    };
  }
  const second = withPitch(main, getPitch(main) + FIRST_STEPS);
  return {
    ...editNote(score, () => withHeads(note, [main, second])),
    head: 1,
    message: "Double note ajoutée. Touche une des deux notes pour changer sa hauteur.",
  };
}

/** `value` : numéro de la note, ou vide pour les deux. */
export const selectHead = ({ selection }, value) => ({
  selection,
  head: value === "" ? null : Number(value),
  message: "",
});

/** Enlève seulement la note choisie dans la double note ; `null` si elle n'est pas seule choisie. */
export function deleteHead(score) {
  const note = readSelectedNote(score);
  if (score.head == null || !note || !isChord(note)) return null;
  const kept = listHeads(note).filter((_, index) => index !== score.head);
  return {
    ...editNote(score, () => withHeads(note, kept)),
    head: null,
    message: "Une des deux notes est supprimée.",
  };
}
