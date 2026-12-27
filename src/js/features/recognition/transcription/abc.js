/** Écrit des notes entendues en ABC : une première version, à corriger dans l'éditeur. */
import {
  countFifths,
  LETTER_NOTES,
  MODE_SHIFTS,
  NOTE_NAMES,
  spellScale,
  getSignature,
} from "../../../shared/music/keys.js";
import { estimateKeys } from "../audio/key-estimate.js";
import { placeOnGrid } from "./grid.js";
import { getMeter } from "./meters.js";
import { cutIntoBars, findParts } from "./parts.js";

const BARS_PER_LINE = 4;
const LAST_NOTE_BONUS = 0.3;
/** Rythmes essayés quand la personne n'en choisit pas. */
const GUESSED_RHYTHMS = ["reel", "jig"];

/** Rend le texte ABC ; mêmes réglages que `transcribe`. */
export const writeAbc = (notes, options) => transcribe(notes, options).abc;

/**
 * `key` : `{ note, mode }`. Le rythme et la tonalité sont devinés s'ils ne sont pas donnés.
 * `firstPosition` : place de la première note dans sa mesure, en croches ; devinée aussi.
 * Rend `{ abc, rhythm, firstPosition }`.
 */
export function transcribe(notes, { rhythm: given, key = guessKey(notes), firstPosition } = {}) {
  const { rhythm, events } = chooseRhythm(notes, given ? [given] : GUESSED_RHYTHMS, firstPosition);
  const meter = getMeter(rhythm);
  const spell = createSpeller(key);
  const { pickup, bars } = cutIntoBars(events, meter);
  const write = (bar) => writeBar(bar, meter.group, spell);
  const parts = findParts(bars, meter).map((part) => layOut(part, write));
  const abc = [
    "X:1",
    "T:Enregistrement",
    `R:${rhythm}`,
    `M:${meter.meter}`,
    "L:1/8",
    `K:${NOTE_NAMES[key.note]}${key.mode}`,
    write(pickup) + parts.join("\n"),
  ].join("\n");
  return { abc, rhythm, firstPosition: events[0].start };
}

/** Le rythme dont les habitudes d'écriture vont le mieux aux notes. */
function chooseRhythm(notes, rhythms, firstPosition) {
  const written = rhythms.map((rhythm) => ({
    rhythm,
    ...placeOnGrid(notes, getMeter(rhythm), firstPosition),
  }));
  return written.reduce((best, other) => (other.cost < best.cost ? other : best));
}

/** Un morceau finit presque toujours sur la note de sa tonalité. */
function guessKey(notes) {
  const last = notes[notes.length - 1].p % 12;
  const getScore = ({ note, score }) => score + (note === last ? LAST_NOTE_BONUS : 0);
  return estimateKeys(notes).reduce((best, key) => (getScore(key) > getScore(best) ? key : best));
}

/** Rend la fonction qui écrit une hauteur dans la tonalité : « ^f », « A, »… */
function createSpeller({ note, mode }) {
  const fifths = countFifths({ note, shift: MODE_SHIFTS[mode] });
  const scale = spellScale(fifths);
  const signature = getSignature(fifths);
  const naturals = Object.fromEntries(
    Object.entries(LETTER_NOTES).map(([letter, value]) => [value, letter]),
  );

  return (pitch) => {
    const heard = pitch % 12;
    let letter = scale[heard];
    let accidental = "";
    let alteration = signature[letter] || 0;
    if (!letter) {
      alteration = naturals[heard] ? 0 : 1;
      letter = naturals[heard - alteration];
      accidental = alteration ? "^" : "=";
    }
    const octave = Math.floor((pitch - alteration) / 12) - 5;
    const name = octave >= 1 ? letter.toLowerCase() : letter;
    return accidental + name + (octave >= 1 ? "'".repeat(octave - 1) : ",".repeat(-octave));
  };
}

/** `|: … :|`, quatre mesures par ligne ; `|1 … :|2 … |` si la fin change. */
function layOut({ bars, isRepeated, endings }, write) {
  const written = bars.map(write);
  const lines = [];
  for (let start = 0; start < written.length; start += BARS_PER_LINE) {
    lines.push(written.slice(start, start + BARS_PER_LINE).join(" | "));
  }
  const music = lines.join(" |\n");
  if (endings) return `|: ${music} |1 ${write(endings[0])} :|2 ${write(endings[1])} |]`;
  return isRepeated ? `|: ${music} :|` : `| ${music} |]`;
}

/** Colle les notes courtes d'un même groupe, pour qu'elles partagent leur barre. */
function writeBar(bar, groupLength, spell) {
  let position = 0;
  let previousLength = 0;
  let text = "";
  for (const { pitches, length, isTied } of bar) {
    const isShort = previousLength > 0 && previousLength < groupLength && length < groupLength;
    const isInGroup = position % groupLength !== 0;
    text += isShort && isInGroup ? "" : " ";
    text += pitches.length > 1 ? `(3${pitches.map(spell).join("")}` : spell(pitches[0]);
    if (pitches.length === 1 && length > 1) text += length;
    if (isTied) text += "-";
    position += length;
    previousLength = length;
  }
  return text.trim();
}
