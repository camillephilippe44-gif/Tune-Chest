/** Notes d'une partition ABC : leur place dans le texte et leur hauteur. */
import { readKeySignature } from "../../../shared/legacy-chords.js";

const MIDDLE_C = 60;
const NATURAL_PITCHES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOT_MUSIC = /^\s*([A-Za-z]:|%)/;
const NOTE = /([\^_=]*)([A-Ga-g])([,']*)/;
/** Dans l'ordre : commentaire, texte, ornement, petites notes, champ, reprise, accord, accord pas
 * fini, barre de mesure, liaison, silence, note. Entre parenthèses : ce que `readLine` utilise. */
const ELEMENTS = new RegExp(
  [
    "%.*",
    '"[^"]*"?',
    "![^!]*!?",
    "\\{[^}]*\\}?",
    "\\[[A-Za-z]:[^\\]]*\\]?",
    "\\[\\d",
    "\\[([^\\]]*)\\]",
    "\\[.*",
    "(\\|)",
    "(-)",
    "([\\^_=]*[zZx][,']*)",
    `(${NOTE.source})`,
  ].join("|"),
  "g",
);

/**
 * Rend `[{ position, pitch }]`. D'un accord, seule la première note écrite compte ;
 * une note liée à la précédente n'est pas répétée.
 */
export function listNotes(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  if (keyLine < 0) return [];
  const reader = createReader(readKeySignature(lines[keyLine].slice(2)));
  let start = 0;
  lines.forEach((line, index) => {
    if (index > keyLine && !NOT_MUSIC.test(line)) reader.readLine(line, start);
    start += line.length + 1;
  });
  return reader.notes;
}

function createReader(keySignature) {
  const notes = [];
  /** Altérations écrites depuis le début de la mesure. */
  let accidentals = {};
  let isTied = false;

  function readPitch(text) {
    const [, signs, name, octaveSigns] = NOTE.exec(text);
    const letter = name.toUpperCase();
    if (signs) accidentals[letter] = count(signs, "^") - count(signs, "_");
    const alteration = accidentals[letter] ?? keySignature[letter] ?? 0;
    const octave = (name === letter ? 0 : 1) + count(octaveSigns, "'") - count(octaveSigns, ",");
    return MIDDLE_C + NATURAL_PITCHES[letter] + alteration + 12 * octave;
  }

  function readLine(line, start) {
    for (const element of line.matchAll(ELEMENTS)) {
      const [, chord, bar, tie, rest, note] = element;
      const position = start + element.index;
      if (bar) accidentals = {};
      if (tie) isTied = true;
      if (rest) isTied = false;
      if (chord && NOTE.test(chord)) {
        const pitch = readPitch(chord);
        if (!isTied) notes.push({ position, pitch });
        isTied = false;
      }
      if (note) {
        const pitch = readPitch(note);
        const previous = notes[notes.length - 1];
        if (!isTied || previous?.pitch !== pitch) notes.push({ position, pitch });
        isTied = false;
      }
    }
  }

  return { notes, readLine };
}

const count = (text, sign) => text.split(sign).length - 1;
