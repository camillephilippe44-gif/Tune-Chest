/** Mélodie d'une partition dessinée par abcjs : la note entendue à chaque moment. Calcul pur. */
import { LETTER_NOTES, parseKey, toNote } from "../../../shared/music/keys.js";
import { getMeter, hasPickup, listWrittenBars } from "../../../shared/music/score-bars.js";

const LETTERS = "CDEFGAB";
const ALTERATIONS = { sharp: 1, flat: -1, natural: 0, dblsharp: 2, dblflat: -2 };
const TOLERANCE = 1e-6;
const FIRST_NOTE_EMPHASIS = 2.2;
const BEAT_EMPHASIS = 1.5;

/** Vrai si ce moment tombe sur un temps. */
export const isOnBeat = (time, beat) => Math.abs(time / beat - Math.round(time / beat)) < TOLERANCE;

/** Durée d'un temps, en rondes : une noire pointée en 6/8, une noire en 4/4. */
export const getBeat = ({ num, den }) => (den === 8 && num % 3 === 0 ? 3 / 8 : 1 / den);

/**
 * `{ meter, beat, bars }`. `bars[mesure]` : `[{ note, time, length, weight }]` ; les notes longues,
 * du début de la mesure ou des temps pèsent plus lourd.
 */
export function readMelody(visual) {
  const meter = getMeter(visual);
  const beat = getBeat(meter);
  const written = listWrittenBars(visual);
  if (hasPickup(visual, written)) written.shift();
  const signature = readSignature(visual);
  const bars = written.map((elements) => readBar(elements, signature, beat));
  return { meter, beat, bars };
}

function readBar(elements, signature, beat) {
  const alterations = new Map();
  return elements
    .filter(({ element, length }) => !element.rest && element.pitches?.length && length > 0)
    .map(({ element, time, length }) => ({
      note: readNote(element.pitches[element.pitches.length - 1], signature, alterations),
      time,
      length,
      weight: length * getEmphasis(time, beat),
    }));
}
/** Une altération vaut jusqu'à la fin de la mesure, à la même octave. */
function readNote({ pitch, accidental }, signature, alterations) {
  const letter = LETTERS[((pitch % 7) + 7) % 7];
  if (accidental in ALTERATIONS) alterations.set(pitch, ALTERATIONS[accidental]);
  return toNote(LETTER_NOTES[letter] + (alterations.get(pitch) ?? signature[letter] ?? 0));
}
function getEmphasis(time, beat) {
  if (time < TOLERANCE) return FIRST_NOTE_EMPHASIS;
  return isOnBeat(time, beat) ? BEAT_EMPHASIS : 1;
}

const getScoreKey = (visual) => visual.lines?.find(({ staff }) => staff)?.staff[0].key;
function readSignature(visual) {
  const accidentals = getScoreKey(visual)?.accidentals || [];
  return Object.fromEntries(
    accidentals.map(({ note, acc }) => [String(note).toUpperCase(), ALTERATIONS[acc] || 0]),
  );
}
/** Tonalité écrite dans la partition, pour un morceau dont la tonalité n'est pas connue. */
export function readScoreKey(visual) {
  const { root = "C", acc = "", mode = "" } = getScoreKey(visual) || {};
  return parseKey(`${root}${acc}${mode}`) || { note: 0, shift: 0 };
}
