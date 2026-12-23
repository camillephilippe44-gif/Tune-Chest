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
import { estimateEighth, guessRhythm } from "./rhythm.js";

/** Croches par mesure, mesure écrite, et croches par groupe. */
const METERS = {
  reel: [8, "4/4", 4],
  jig: [6, "6/8", 3],
  "slip jig": [9, "9/8", 3],
  hornpipe: [8, "4/4", 4],
  polka: [4, "2/4", 2],
  slide: [12, "12/8", 3],
  waltz: [6, "3/4", 2],
  mazurka: [6, "3/4", 2],
  "slow air": [6, "3/4", 2],
  march: [8, "4/4", 4],
  barndance: [8, "4/4", 4],
};
const BARS_PER_LINE = 4;
/** Silence écrit au-delà de cette part d'une croche. */
const SHORTEST_REST = 0.8;

/** `key` : `{ note, mode }`. Le rythme et la tonalité sont devinés s'ils ne sont pas donnés. */
export function writeAbc(notes, { rhythm: givenRhythm, key = estimateKeys(notes)[0] } = {}) {
  const eighth = estimateEighth(notes);
  const rhythm = givenRhythm || guessRhythm(notes, eighth);
  const [barLength, meter, groupLength] = METERS[rhythm] || METERS.reel;
  const spell = createSpeller(key);
  const bars = fillBars(listSounds(notes, eighth, spell), barLength);
  return [
    "X:1",
    "T:Enregistrement",
    `R:${rhythm}`,
    `M:${meter}`,
    "L:1/8",
    `K:${NOTE_NAMES[key.note]}${key.mode}`,
    layOut(bars, barLength, METERS[rhythm] ? groupLength : METERS.reel[2]),
  ].join("\n");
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

/** Notes et silences `{ name, length }`, durées en croches. */
function listSounds(notes, eighth, spell) {
  return notes.flatMap((note, index) => {
    const next = notes[index + 1];
    const untilNext = next ? next.t - note.t : note.d;
    const silence = next ? next.t - (note.t + note.d) : 0;
    const length = Math.max(1, Math.round(untilNext / eighth));
    const hasRest = silence > SHORTEST_REST * eighth && length > 1;
    const rest = hasRest ? Math.min(length - 1, Math.round(silence / eighth)) : 0;
    const sound = { name: spell(note.p), length: length - rest };
    return rest ? [sound, { name: "z", length: rest, isRest: true }] : [sound];
  });
}

/** Coupe les notes qui dépassent de la mesure ; elles continuent, liées, dans la suivante. */
function fillBars(sounds, barLength) {
  const bars = [[]];
  let position = 0;
  for (const { name, length, isRest } of sounds) {
    let left = length;
    while (left > 0) {
      const taken = Math.min(left, barLength - position);
      left -= taken;
      const tie = left > 0 && !isRest ? "-" : "";
      const text = name + (taken > 1 ? taken : "") + tie;
      bars[bars.length - 1].push({ text, length: taken, isRest });
      position += taken;
      if (position < barLength) continue;
      bars.push([]);
      position = 0;
    }
  }
  return bars;
}

function layOut(bars, barLength, groupLength) {
  const written = bars.map((bar) => joinGroups(bar, groupLength));
  const isLastEmpty = !written[written.length - 1];
  const full = isLastEmpty ? written.slice(0, -1) : written;
  const lines = [];
  for (let start = 0; start < full.length; start += BARS_PER_LINE) {
    lines.push(full.slice(start, start + BARS_PER_LINE).join(" | "));
  }
  return `${lines.join(" |\n")} |]`;
}

/** Colle les notes courtes d'un même groupe, pour qu'elles partagent leur barre. */
function joinGroups(bar, groupLength) {
  let position = 0;
  let previousLength = 0;
  let text = "";
  for (const { text: name, length, isRest } of bar) {
    const isShort = previousLength > 0 && previousLength < groupLength && length < groupLength;
    const isInGroup = position % groupLength !== 0;
    text += (isShort && isInGroup && !isRest ? "" : " ") + name;
    position += length;
    previousLength = isRest ? 0 : length;
  }
  return text.trim();
}
