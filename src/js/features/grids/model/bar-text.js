/** Accords d'une mesure écrits dans un champ de texte : « D G/B ». */
import { formatTypedChord, readTypedText } from "../../../shared/chord-timing.js";

export const MAX_CHORDS = 4;

export const formatBar = (bar) => bar.map(formatTypedChord).join(" ");

/** `unify` ramène les symboles (Δ, ø…) à l'écriture simple. */
export const readBar = (text, unify = (chord) => chord) =>
  readTypedText(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, MAX_CHORDS)
    .map(unify);
