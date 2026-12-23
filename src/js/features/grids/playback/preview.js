/** Fait entendre un accord, sauf pendant la lecture d'une grille. */
import { isGridPlaying, playChord, releaseGridCursor } from "../../../shared/legacy-audio.js";
import { listChordNotes } from "../model/chord-notes.js";

const DURATION = 0.45;

export function previewChord(chord) {
  if (isGridPlaying()) return;
  const notes = listChordNotes(chord);
  if (!notes) return;
  releaseGridCursor();
  playChord(notes, DURATION);
}
