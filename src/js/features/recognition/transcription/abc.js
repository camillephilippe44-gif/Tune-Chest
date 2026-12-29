/** Écrit des notes entendues en ABC : une première version, à corriger dans l'éditeur. */
import {
  countWrittenFifths,
  LETTER_NOTES,
  getSignature,
  spellScale,
  spellTonic,
} from "../../../shared/music/keys.js";
import { estimateKeys } from "../audio/key-estimate.js";
import { placeOnGrid } from "./grid.js";
import { getMeter } from "./meters.js";
import { cutIntoBars, findParts } from "./parts.js";

const BARS_PER_LINE = 4;
const LAST_NOTE_BONUS = 0.3;
/** Coût accepté en suivant le tempo tapé, par rapport à une écriture libre. */
const MOST_COUNTED_SHARE = 1.5;
const START_MARGIN = 10;
const ACCIDENTALS = { "-1": "_", 0: "=", 1: "^" };
/** Rythmes essayés quand la personne n'en choisit pas. */
const GUESSED_RHYTHMS = ["reel", "jig"];

/** Rend le texte ABC ; mêmes réglages que `transcribe`. */
export const writeAbc = (notes, options) => transcribe(notes, options).abc;

/**
 * `key` : `{ note, mode, tonic }`, `tonic` facultatif : « Gb » plutôt que « F# ».
 * Le rythme et la tonalité sont devinés s'ils ne sont pas donnés.
 * `firstPosition` : place de la première note dans sa mesure, en croches ; devinée aussi.
 * `beat` : temps du tempo tapé (state.js). Rend `{ abc, rhythm, firstPosition }`.
 */
export function transcribe(
  notes,
  { rhythm: given, key = guessKey(notes), firstPosition, beat } = {},
) {
  const rhythms = given ? [given] : GUESSED_RHYTHMS;
  const { rhythm, events } = chooseRhythm(notes, rhythms, { firstPosition, beat });
  const meter = getMeter(rhythm);
  const { note, mode, tonic = spellTonic(note, mode) } = key;
  const spell = createSpeller(`${tonic}${mode}`);
  const { pickup, bars } = cutIntoBars(events, meter);
  const write = (bar) => writeBar(bar, meter.group, spell);
  const parts = findParts(bars, meter).map((part) => layOut(part, write));
  const abc = [
    "X:1",
    "T:Enregistrement",
    `R:${rhythm}`,
    `M:${meter.meter}`,
    "L:1/8",
    `K:${tonic}${mode}`,
    write(pickup) + parts.join("\n"),
  ].join("\n");
  return { abc, rhythm, firstPosition: events[0].start };
}

/** Le rythme dont les habitudes d'écriture vont le mieux aux notes. */
function chooseRhythm(notes, rhythms, { firstPosition, beat }) {
  const written = rhythms.map((rhythm) => ({
    rhythm,
    ...placeNotes(notes, getMeter(rhythm), { firstPosition, beat }),
  }));
  return written.reduce((best, other) => (other.cost < best.cost ? other : best));
}

/** Suit le tempo tapé, sauf si la personne a joué à une tout autre vitesse. */
function placeNotes(notes, meter, { firstPosition, beat }) {
  const free = placeOnGrid(notes, meter, { firstPosition });
  if (!beat) return free;
  const counted = placeOnGrid(notes, meter, { firstPosition, beat });
  return counted.cost <= MOST_COUNTED_SHARE * free.cost + START_MARGIN ? counted : free;
}

/** Un morceau finit presque toujours sur la note de sa tonalité. */
function guessKey(notes) {
  const last = notes[notes.length - 1].p % 12;
  const getScore = ({ note, score }) => score + (note === last ? LAST_NOTE_BONUS : 0);
  return estimateKeys(notes).reduce((best, key) => (getScore(key) > getScore(best) ? key : best));
}

/**
 * Rend `spell(pitch, bar)`, qui écrit une hauteur dans la tonalité : « ^f », « A, »… `bar` retient
 * les altérations déjà écrites dans la mesure, qui valent jusqu'à la barre.
 */
function createSpeller(keyName) {
  const fifths = countWrittenFifths(keyName);
  const scale = spellScale(fifths);
  const signature = getSignature(fifths);
  const naturals = Object.fromEntries(
    Object.entries(LETTER_NOTES).map(([letter, value]) => [value, letter]),
  );

  return (pitch, bar) => {
    const heard = pitch % 12;
    let letter = scale[heard];
    let alteration = signature[letter] || 0;
    if (!letter) {
      alteration = naturals[heard] ? 0 : 1;
      letter = naturals[heard - alteration];
    }
    const octave = Math.floor((pitch - alteration) / 12) - 5;
    const name =
      (octave >= 1 ? letter.toLowerCase() : letter) +
      (octave >= 1 ? "'".repeat(octave - 1) : ",".repeat(-octave));
    // Certains logiciels étendent l'altération aux autres octaves, d'autres non : on l'écrit
    // dès que l'une des deux lectures serait fausse.
    const everyOctave = letter.toLowerCase().repeat(2);
    const isClear = [name, everyOctave].every(
      (place) => (bar.get(place) ?? (signature[letter] || 0)) === alteration,
    );
    bar.set(name, alteration).set(everyOctave, alteration);
    return (isClear ? "" : ACCIDENTALS[alteration]) + name;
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
  const accidentals = new Map();
  const write = (pitch) => spell(pitch, accidentals);
  let position = 0;
  let previousLength = 0;
  let text = "";
  for (const { pitches, length, isTied } of bar) {
    const isShort = previousLength > 0 && previousLength < groupLength && length < groupLength;
    const isInGroup = position % groupLength !== 0;
    text += isShort && isInGroup ? "" : " ";
    text += pitches.length > 1 ? `(3${pitches.map(write).join("")}` : write(pitches[0]);
    if (pitches.length === 1 && length > 1) text += length;
    if (isTied) text += "-";
    position += length;
    previousLength = length;
  }
  return text.trim();
}
