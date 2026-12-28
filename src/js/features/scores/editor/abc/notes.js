/**
 * Lecture et écriture d'une note ABC, avec tout ce qui la précède (ornements, accords) et la suit.
 * `~^c'3/2-` → `{ prefix: "~", accidental: "^", letter: "c", octave: "'", length: "3/2", suffix: "-" }`
 * Un accord a `chord` (son contenu) au lieu des trois du milieu. Aucun accès à l'écran.
 */
import { readPitch, writePitch } from "../../../../shared/abc/pitches.js";

const TEXT = '"[^"]*"';
const DECORATION = "![^!\\s|]*!|\\+[^+]*\\+|[.~HLMOPSTuv]";
const GRACE_NOTES = "\\{[^}]*\\}";
const GROUP_START = "\\(\\d(?::\\d*){0,2}|\\(";
const PREFIX = `((?:${TEXT}|${DECORATION}|${GRACE_NOTES}|${GROUP_START})*)`;
const LENGTH = "(\\d*(?:\\/\\d*)*)";
const REST_OF_TEXT = "([\\s\\S]*)$";
const NOTE = new RegExp(`^${PREFIX}([\\^_=]{0,2})([A-Ga-gzZx])([',]*)${LENGTH}${REST_OF_TEXT}`);
const CHORD = new RegExp(`^${PREFIX}\\[([^\\]]*)\\]${LENGTH}${REST_OF_TEXT}`);

/** Une note d'un accord, avec sa durée si elle est écrite. */
const CHORD_NOTE = /([\^_=]{0,2})([A-Ga-g])([',]*)(\d*(?:\/\d*)*)/g;

const REST = /[zZx]/;
const QUOTED_TEXT = /"[^"]*"/g;
const BAR_LINE = /[|:\]]/;

/** Rend `null` si ce n'est ni une note, ni un silence, ni un accord. */
export function readNote(text) {
  const note = NOTE.exec(text);
  if (note) {
    const [, prefix, accidental, letter, octave, length, suffix] = note;
    return { prefix, accidental, letter, octave, length, suffix };
  }
  const chord = CHORD.exec(text);
  if (!chord) return null;
  const [, prefix, content, length, suffix] = chord;
  return { prefix, chord: content, length, suffix };
}

export const isChord = ({ chord }) => chord != null;
export const isRest = (note) => !isChord(note) && REST.test(note.letter);
/** Une seule note, qui n'est pas un silence. */
export const isPlainNote = (note) => Boolean(note) && !isChord(note) && !isRest(note);

/** Une note ou plusieurs ensemble, mais pas un silence. */
export const isSounding = (note) => Boolean(note) && !isRest(note);

/** Notes jouées ensemble : `[{ accidental, letter, octave, length }]`, la principale d'abord. */
export function listHeads(note) {
  if (!isChord(note)) {
    const { accidental, letter, octave } = note;
    return [{ accidental, letter, octave, length: "" }];
  }
  return [...note.chord.matchAll(CHORD_NOTE)].map(([, accidental, letter, octave, length]) => ({
    accidental,
    letter,
    octave,
    length,
  }));
}
/** Remplace les notes jouées ensemble ; s'il n'en reste qu'une, c'est une note simple. */
export function withHeads(note, heads) {
  const { prefix, length, suffix } = note;
  if (heads.length > 1) {
    const chord = heads.map((head) => writeHead(head) + (head.length || "")).join("");
    return { prefix, chord, length, suffix };
  }
  const [{ accidental, letter, octave, length: ownLength }] = heads;
  return { prefix, accidental, letter, octave, length: length || ownLength, suffix };
}

export const writeHead = ({ accidental, letter, octave }) => accidental + letter + octave;
export const writeNote = (note) =>
  note.prefix + (isChord(note) ? `[${note.chord}]` : writeHead(note)) + note.length + note.suffix;

export const getPitch = ({ letter, octave }) => readPitch(letter, octave);
export function withPitch(note, pitch, accidental = "") {
  const written = writePitch(pitch);
  return { ...note, accidental, letter: written[0], octave: written.slice(1) };
}

export const getStartSpace = (text) => /^\s*/.exec(text)[0];
export const getEndSpace = (text) => /\s*$/.exec(text)[0];
export const removeTexts = (text) => text.replace(QUOTED_TEXT, "");
/** Vrai si une barre de mesure est écrite dans le texte. */
export const hasBarLine = (text) => BAR_LINE.test(removeTexts(text));
export const removeRoll = (prefix) => prefix.replace(/!roll!|!irishroll!|~/g, "");
export const hasRoll = (prefix) => /!roll!|~|!irishroll!/.test(prefix);
