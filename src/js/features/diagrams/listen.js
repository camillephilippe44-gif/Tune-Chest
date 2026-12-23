/** Fait entendre une position, sans décompte et sans déplacer le curseur de la grille. */
import { getOpenStrings } from "../../shared/legacy-chords.js";
import { isGridPlaying, playChord, releaseGridCursor } from "../../shared/legacy-audio.js";
import { settings } from "./settings.js";

const DURATION = 0.6;
const VOLUME = 0.05;

export function playPosition(frets) {
  if (isGridPlaying()) return;
  releaseGridCursor();
  const openStrings = getOpenStrings(settings.instrument);
  const notes = frets.flatMap((fret, string) =>
    fret < 0 ? [] : [[openStrings[string] + fret, VOLUME]],
  );
  if (notes.length) playChord(notes, DURATION);
}
