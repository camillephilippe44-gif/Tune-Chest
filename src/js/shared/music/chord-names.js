/** Noms d'accords : transposition, et symboles (Δ, ø, °). Calcul pur. */
import { renameChord, SAME_CHORD } from "../chord-timing.js";
import { NOTE_NAMES, toNote } from "./keys.js";

export const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
/** Écritures rares des touches blanches. */
const RARE_NAMES = { "B#": 0, Fb: 4, "E#": 5, Cb: 11 };
/** Écriture imposée : bémols ou dièses. */
export const FLATS = "f";
export const SHARPS = "s";

const NAME = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/;
const ROOT_AND_TYPE = /^([A-G][#b]?)([^/]*)/;

/** « F# » → 6 ; rien si ce n'est pas une note. */
export function getNoteNumber(name) {
  if (name in RARE_NAMES) return RARE_NAMES[name];
  const number = [SHARP_NAMES, FLAT_NAMES]
    .map((names) => names.indexOf(name))
    .find((index) => index >= 0);
  return number;
}
/** `{ root, type, bass }`, `bass` étant absente si l'accord n'est pas renversé ; ou `null`. */
export function splitChord(name) {
  const match = NAME.exec(name);
  return match && { root: match[1], type: match[2], bass: match[3] };
}

/** `spelling` : `f` bémols, `s` dièses ; sinon l'accord garde son genre d'altération. */
export function transposeChord(chord, semitones, spelling) {
  if (chord === SAME_CHORD || !semitones) return String(chord);
  return renameChord(chord, (name) => transposeName(name, semitones, spelling));
}
function transposeName(name, semitones, spelling) {
  const chord = splitChord(name);
  if (!chord) return name;
  const names = getNames(spelling || findSpelling(chord));
  const move = (note) => {
    const number = getNoteNumber(note);
    return number === undefined ? note : names[toNote(number + semitones)];
  };
  return move(chord.root) + chord.type + (chord.bass ? `/${move(chord.bass)}` : "");
}
function findSpelling({ root, bass = "" }) {
  const notes = root + bass;
  if (notes.includes("#")) return SHARPS;
  return notes.includes("b") ? FLATS : null;
}
const getNames = (spelling) =>
  ({ [FLATS]: FLAT_NAMES, [SHARPS]: SHARP_NAMES })[spelling] || NOTE_NAMES;

const changeType = (chord, change) =>
  String(chord).replace(ROOT_AND_TYPE, (text, root, type) => root + change(type));

/** « Cmaj7 » → « CΔ7 ». */
export const writeSymbols = (chord) =>
  changeType(chord, (type) =>
    type.replace(/^maj/, "Δ").replace(/^m7b5/, "ø7").replace(/^dim/, "°").replace(/^aug/, "+"),
  );
/** « Am7 » → « A−7 ». */
export const writeMinusSign = (chord) =>
  changeType(chord, (type) => type.replace(/^m(?:in)?(?!aj)/, "−"));
/** Ramène les symboles à l'écriture simple : « CΔ » → « Cmaj7 », « A- » → « Am ». */
export const readSymbols = (chord) =>
  changeType(chord, (type) =>
    type
      .replace(/^Δ7?/, "maj7")
      .replace(/^ø7?/, "m7b5")
      .replace(/^°/, "dim")
      .replace(/^\+/, "aug")
      .replace(/^[-−]/, "m"),
  );
