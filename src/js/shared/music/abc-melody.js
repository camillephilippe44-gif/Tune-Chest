/** Lit la mélodie d'une partition ABC : hauteurs et durées, sans dessin ni lecture. */
import { LETTER_NOTES, readSignature } from "./keys.js";

const MIDDLE_C = 60;
const REST = /[zx]/i;
/** Altération, lettre, octaves, durée et barres de fraction. */
const NOTE = /([\^_=]*)([A-Ga-gzZx])([,']*)(\d*)(\/*)(\d*)/y;
const TUPLET = /\((\d)[:\d]*/y;
/** `A>B` : la première note prend de la durée à la seconde ; `A<B` : l'inverse. */
const BROKEN_RHYTHM = /(>+)|(<+)/y;
/** Double note : la mélodie est la première. */
const CHORD_MELODY = /\[([\^_=]*[A-Ga-g][,']*)[^\]|:]*\]/g;
const CHORD = /\[(?!\d)[^\]]*\]/y;

/** `{ pitches, durations }` : numéros MIDI, et durées en croches. Les silences sont sautés. */
export function readMelody(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  if (keyLine < 0) return { pitches: [], durations: [] };
  const eighths = readUnit(lines.slice(0, keyLine)) * 8;
  const signature = readSignature(lines[keyLine].slice(2));
  const notes = readNotes(getMusic(lines.slice(keyLine + 1)), signature);
  const sounding = notes.filter(({ pitch }) => pitch !== null);
  return {
    pitches: sounding.map(({ pitch }) => pitch),
    durations: sounding.map(({ duration }) => duration * eighths),
  };
}

/** Durée d'une note écrite sans chiffre, en fraction de ronde. */
function readUnit(header) {
  const readFraction = (field) => {
    const line = header.find((text) => text.startsWith(field));
    const fraction = /(\d+)\s*\/\s*(\d+)/.exec(line || "");
    return fraction ? fraction[1] / fraction[2] : null;
  };
  if (header.some((line) => line.startsWith("L:"))) return readFraction("L:") ?? 1 / 8;
  return (readFraction("M:") ?? 1) < 0.75 ? 1 / 16 : 1 / 8;
}

/** Enlève commentaires, champs, accords, décorations et petites notes. */
const getMusic = (lines) =>
  lines
    .filter((line) => !/^\s*[A-Za-z]:/.test(line))
    .map((line) => line.replace(/%.*$/, ""))
    .join(" ")
    .replace(/"[^"]*"/g, "")
    .replace(/![^!\s|]*!/g, "")
    .replace(/\+[^+]*\+/g, "")
    .replace(/\{[^}]*\}/g, "")
    .replace(/\[[A-Za-z]:[^\]]*\]/g, "")
    .replace(CHORD_MELODY, "$1");

function matchAt(pattern, text, index) {
  pattern.lastIndex = index;
  return pattern.exec(text);
}

function readNotes(music, signature) {
  const notes = [];
  let index = 0;
  let measureAlterations = {};
  let tripletNotes = 0;
  let isTied = false;
  /** Rythme pointé : ce qui reste de sa durée à la prochaine note. */
  let nextShare = 1;

  while (index < music.length) {
    const note = matchAt(NOTE, music, index);
    if (note) {
      index += note[0].length;
      addNote(note);
      continue;
    }
    const broken = matchAt(BROKEN_RHYTHM, music, index);
    if (broken) {
      index += broken[0].length;
      breakRhythm(broken);
      continue;
    }
    const group = matchAt(TUPLET, music, index) || matchAt(CHORD, music, index);
    if (group?.[1]) tripletNotes = group[1] === "3" ? 3 : 0;
    const sign = music[index];
    if (sign === "|") measureAlterations = {};
    if (sign === "-") isTied = true;
    index += group ? group[0].length : 1;
  }
  return notes;

  function breakRhythm([signs, isFirstLonger]) {
    const short = 0.5 ** signs.length;
    const previous = notes[notes.length - 1];
    if (previous) previous.duration *= isFirstLonger ? 2 - short : short;
    nextShare = isFirstLonger ? short : 2 - short;
  }

  function addNote([, accidental, letter, octaves, count, slashes, divisor]) {
    let duration = readDuration(count, slashes, divisor);
    if (tripletNotes > 0) {
      duration *= 2 / 3;
      tripletNotes -= 1;
    }
    duration *= nextShare;
    nextShare = 1;
    if (REST.test(letter)) {
      notes.push({ pitch: null, duration });
      return;
    }
    const pitch = readPitch(accidental, letter, octaves);
    const previous = notes[notes.length - 1];
    if (isTied && previous?.pitch === pitch) previous.duration += duration;
    else notes.push({ pitch, duration });
    isTied = false;
  }

  function readPitch(accidental, letter, octaves) {
    const name = letter.toUpperCase();
    if (accidental) {
      const sharps = accidental.split("^").length - 1;
      measureAlterations[name] = sharps - (accidental.split("_").length - 1);
    }
    const alteration = measureAlterations[name] ?? signature[name] ?? 0;
    let octave = letter === name ? 0 : 1;
    for (const mark of octaves) octave += mark === "'" ? 1 : -1;
    return MIDDLE_C + LETTER_NOTES[name] + alteration + 12 * octave;
  }
}

function readDuration(count, slashes, divisor) {
  const units = count ? Number(count) : 1;
  if (!slashes) return units;
  return units / (divisor ? Number(divisor) : 2 ** slashes.length);
}
