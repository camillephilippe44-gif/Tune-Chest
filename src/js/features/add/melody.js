/** Notes tapées pour chercher un morceau : « D F# A d » (minuscules : octave du haut). */
import { getPitches } from "../../shared/legacy-search.js";

export const SHARP = "#";
export const ERASE = "⌫";
export const KEYBOARD_NOTES = ["D", "E", "F", "G", "A", "B", "c", "d", "e", "f", "g", "a", "b"];

/** Écrit les dièses et bémols comme en ABC (F# devient ^F) et retire le reste. */
export function toAbcNotes(text) {
  return String(text || "")
    .replace(/([A-Ga-g])\s*(#|♯)/g, "^$1")
    .replace(/([A-Ga-g])(b|♭)(?![a-g])/g, "_$1")
    .replace(/[^A-Ga-g^_=,' ]/g, " ");
}

export const readPitches = (text) => getPitches(`X:1\nL:1/8\nK:C\n${toAbcNotes(text)}\n`);

/** Texte après une touche du petit clavier. */
export function typeNote(text, note) {
  const typed = text.trimEnd();
  if (note === ERASE) return typed.replace(/\s*\S+$/, "");
  if (note === SHARP) return typed && `${typed}#`;
  return typed ? `${typed} ${note}` : note;
}
