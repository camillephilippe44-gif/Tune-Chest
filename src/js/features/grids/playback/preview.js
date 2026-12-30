/** Fait entendre un accord, sauf pendant la lecture d'une grille. */
import { isGridPlaying, playChord, releaseGridCursor } from "../../../bridges/audio.js";
import { listChordNotes } from "../../../shared/music/chord-notes.js";

const DURATION = 0.45;

export function previewChord(chord) {
  if (isGridPlaying()) return;
  const notes = listChordNotes(chord);
  if (!notes) return;
  releaseGridCursor();
  playChord(notes, DURATION);
}
