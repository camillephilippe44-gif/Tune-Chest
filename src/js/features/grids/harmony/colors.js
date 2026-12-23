/**
 * Couleurs d'une proposition automatique. Chaque changement est tiré au sort, puis vérifié avec la
 * mélodie. Calcul pur : `bars` est la liste des mesures, modifiée sur place.
 */
import { SAME_CHORD, renameChord, stripChordTiming } from "../../../shared/chord-timing.js";
import { FLAT_NAMES, SHARP_NAMES } from "../../../shared/music/chord-names.js";
import { toNote } from "../../../shared/music/keys.js";
import {
  findLastChord,
  fitsMelody,
  listChordNotes,
  listNotesBetween,
  listNotesUnder,
  readChord,
} from "./coloring.js";

const happens = (probability) => Math.random() < probability;

/** `change({ chord, notes })` rend le nouveau nom, ou rien. Les accords renversés restent tels quels. */
function changeChords(bars, melody, change) {
  bars.forEach((bar, barIndex) =>
    bar.forEach((text, index) => {
      const chord = text === SAME_CHORD ? null : readChord(text);
      if (!chord || chord.bass) return;
      const name = change({ chord, notes: listNotesUnder(melody, bars, barIndex, index) });
      if (name) bar[index] = renameChord(text, () => name);
    }),
  );
}

/** Septièmes : m7, 7 ou maj7, si elles sont dans la gamme. */
function addSevenths(bars, { melody }) {
  const { scale, beat } = melody;
  const types = { m: ["m7"], "": ["7", "maj7"] };
  changeChords(bars, melody, ({ chord: { note, root, type }, notes }) => {
    const newType = types[type]?.find((candidate) => {
      const seventh = toNote(note + (candidate === "maj7" ? 11 : 10));
      if (!scale.includes(seventh)) return false;
      const isInMelody = notes.some((heard) => heard.note === seventh);
      if (!happens(isInMelody ? 0.7 : 0.28)) return false;
      return fitsMelody(listChordNotes(note, candidate), notes, { minimum: 0.35, beat });
    });
    return newType && root + newType;
  });
}

/** III, IV et V en septième. */
function addSurf(bars, { melody, tonic }) {
  if (!tonic) return;
  changeChords(bars, melody, ({ chord: { note, root, type }, notes }) => {
    if (![3, 4, 5, 7].includes(toNote(note - tonic.note)) || type === "7") return null;
    const fits = { minimum: 0.4, beat: melody.beat };
    return fitsMelody(listChordNotes(note, "7"), notes, fits) && `${root}7`;
  });
}

/** Accord de passage au milieu de la mesure, entre deux accords à un ton l'un de l'autre. */
function addPassingChords(bars, { melody }) {
  const { barLength, beat } = melody;
  for (let bar = 0; bar < bars.length - 1; bar++) {
    const chords = bars[bar].filter((chord) => chord !== SAME_CHORD);
    const nextText = bars[bar + 1].find((chord) => chord !== SAME_CHORD);
    const currentText = findLastChord(bars, bar);
    const current = currentText && readChord(currentText);
    const next = nextText && readChord(nextText);
    if (chords.length > 1 || !current || !next) continue;
    const passing = findPassingChord(current.note, next.note);
    if (!passing || !happens(0.75)) continue;
    const firstHalf = listNotesBetween(melody, bar, 0, barLength / 2);
    const secondHalf = listNotesBetween(melody, bar, barLength / 2, barLength);
    const fits =
      fitsMelody(passing.notes, secondHalf, { minimum: 0.4, beat }) &&
      fitsMelody(listChordNotes(current.note, current.type), firstHalf, { minimum: 0.3, beat });
    if (fits) bars[bar] = [chords[0] || currentText, passing.name];
  }
}
function findPassingChord(from, to) {
  const interval = toNote(to - from);
  if (interval !== 2 && interval !== 10) return null;
  const isRising = interval === 2;
  const note = toNote(from + (isRising ? 1 : 11));
  const type = isRising ? "dim" : "m7b5";
  const names = isRising ? SHARP_NAMES : FLAT_NAMES;
  return { name: names[note] + type, notes: listChordNotes(note, type) };
}

/** Tonique tenue, septième degré baissé, accords sans tierce, accords en avance. */
function addDervish(bars, { melody, tonic }) {
  if (!tonic) return;
  const { scale, beat } = melody;
  const hasFlatSeventh = scale.includes(toNote(tonic.note + 10));
  const tonicType = scale.includes(toNote(tonic.note + 4)) ? "" : "m";
  changeChords(bars, melody, ({ chord: { note, root, type }, notes }) => {
    const interval = toNote(note - tonic.note);
    if (interval !== 0 && happens(0.35)) {
      const tonicNotes = listChordNotes(tonic.note, tonicType);
      if (fitsMelody(tonicNotes, notes, { minimum: 0.5, beat })) return tonic.name + tonicType;
    }
    if (hasFlatSeventh && interval === 7 && happens(0.5)) {
      const flatSeventh = toNote(tonic.note + 10);
      const chordNotes = listChordNotes(flatSeventh, "");
      if (fitsMelody(chordNotes, notes, { minimum: 0.4, beat })) return FLAT_NAMES[flatSeventh];
    }
    const canBeOpen = [0, 7, 10].includes(interval) && !/7|9|6|dim|aug|sus/.test(type);
    if (!canBeOpen || !happens(0.5)) return null;
    const isThird = (heard) => [3, 4].includes(toNote(heard.note - note));
    return notes.some(isThird) ? null : `${root}5`;
  });
  anticipate(bars, { melody });
}

/** Une mesure sur deux, un nouvel accord arrive parfois un temps plus tôt. */
export function anticipate(bars, { melody }) {
  const { barLength, beat } = melody;
  for (let bar = 1; bar < bars.length; bar += 2) {
    const [text] = bars[bar];
    const chord = text && text !== SAME_CHORD && readChord(text);
    if (!chord || chord.beats || chord.eighths) continue;
    const previous = findLastChord(bars, bar - 1);
    if (previous && stripChordTiming(previous) === text) continue;
    const notes = listChordNotes(chord.note, chord.type) || [chord.note, toNote(chord.note + 7)];
    const lastBeat = listNotesBetween(melody, bar - 1, barLength - beat, barLength);
    if (!happens(0.3)) continue;
    if (fitsMelody(notes, lastBeat, { minimum: 0.3, beat, onlyLong: true })) {
      bars[bar][0] = `${text}^`;
    }
  }
}

/** `(bars, { melody, tonic })` ; `tonic` : `{ note, name }`, ou `null`. */
export const COLORS = {
  "7e": addSevenths,
  surf: addSurf,
  jazz: addPassingChords,
  dervish: addDervish,
};
