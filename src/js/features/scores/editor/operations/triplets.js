/** Triolets : une note longue ou 2 croches deviennent 3 notes, et l'inverse. */
import {
  readLength,
  scaleLength,
  writeLength,
  isSameLength,
} from "../../../../shared/abc/lengths.js";
import {
  getEndSpace,
  getPitch,
  isPlainNote,
  removeRoll,
  withPitch,
  writeHead,
} from "../abc/notes.js";
import {
  areInSameBar,
  getNoteText,
  getSelectedIndex,
  getWrittenLength,
  isCompound,
  readNoteAt,
  readSelectedNote,
  replaceText,
  warn,
} from "../abc/score.js";
import { regroup } from "./grouping.js";
import { editNote } from "./pitch.js";

const TRIPLET = "(3";
const TRIPLET_START = /\(3(?::\d*){0,2}/;
const EIGHTH = 1 / 8;
const SIXTEENTH = 1 / 16;

const isTripletStart = (note) => TRIPLET_START.test(note.prefix);
/** Note sans ce qui la suit (liaison, espace). */
const writeWithoutSuffix = (note) => note.prefix + writeHead(note) + note.length;
/** Même hauteur, sans l'altération : elle vaut pour toute la mesure. */
const writeRepeated = ({ letter, octave }, length) => letter + octave + length;

export function toggleTriplet(score) {
  if (!score.selection) return null;
  const note = readSelectedNote(score);
  if (!isPlainNote(note)) return warn("Triplet : touche une note.");
  if (isTripletStart(note)) return removeTriplet(score, note);
  if (isInsideTriplet(score)) {
    return warn("Cette note fait déjà partie d’un triplet : touche sa 1re note pour le retirer.");
  }
  return (
    (isCompound(score.meter) && toggleSixteenths(score, note)) ||
    splitLongNote(score, note) ||
    joinTwoNotes(score, note)
  );
}

function isInsideTriplet(score) {
  const { abc, notes, selection } = score;
  const index = getSelectedIndex(score);
  return notes
    .slice(Math.max(0, index - 2), index)
    .some(
      (note) =>
        TRIPLET_START.test(getNoteText(abc, note)) &&
        areInSameBar(abc, { end: note.start }, selection),
    );
}

/** Remplace de la note choisie jusqu'à `end` ; la première note écrite reste choisie. */
const replaceFrom = ({ abc, selection: { start } }, end, first, others, message) => ({
  abc: replaceText(abc, start, end, first + others),
  selection: { start, end: start + first.trimEnd().length },
  followUps: [regroup],
  message,
});
const getSelectedEndSpace = ({ abc, selection }) =>
  getEndSpace(abc.slice(selection.start, selection.end));

/** En mesure ternaire, une croche devient 2 doubles-croches plutôt qu'un triolet. */
function toggleSixteenths(score, note) {
  const { abc, notes, selection } = score;
  const length = getWrittenLength(abc, note);
  const head = note.prefix + writeHead(note);
  if (isSameLength(length, EIGHTH)) {
    const half = scaleLength(note.length, 1, 2);
    const others = writeRepeated(note, half) + getSelectedEndSpace(score);
    const message =
      "Mesure ternaire : la croche est devenue 2 doubles-croches. Retouche la 2e note si besoin.";
    return replaceFrom(score, selection.end, head + half, others, message);
  }
  const next = notes[getSelectedIndex(score) + 1];
  if (!isSameLength(length, SIXTEENTH) || !isSimilarNote(score, note, next)) return null;
  const first = head + scaleLength(note.length, 2, 1);
  const message = "Les 2 doubles-croches sont redevenues une croche.";
  return replaceFrom(score, next.end, first, getEndSpace(getNoteText(abc, next)), message);
}

/** Vrai si la note suivante a la même durée, dans la même mesure. */
function isSimilarNote({ abc, selection }, note, next) {
  const nextNote = next && readNoteAt(abc, next);
  return (
    isPlainNote(nextNote) &&
    nextNote.length === note.length &&
    areInSameBar(abc, { end: selection.end - 1 }, next)
  );
}

function removeTriplet(score, note) {
  const { abc, notes, selection } = score;
  const index = getSelectedIndex(score);
  const [second, third] = notes.slice(index + 1, index + 3);
  const lastNote = third && readNoteAt(abc, third);
  const first = { ...note, prefix: note.prefix.replace(TRIPLET_START, "") };
  if (!isPlainNote(lastNote) || !areInSameBar(abc, { end: selection.start }, third)) {
    return {
      ...editNote(score, () => first),
      message: "Triplet retiré : vérifie les mesures.",
    };
  }
  const kept = chooseSecondNote(note, readNoteAt(abc, second), lastNote);
  const others = writeWithoutSuffix(kept) + getEndSpace(getNoteText(abc, third));
  const message = "Triplet remplacé par 2 croches.";
  return replaceFrom(score, third.end, writeWithoutSuffix(first), others, message);
}

/** `(3GAG` vient de `GA` : quand la 3e note répète la 1re, c'est celle du milieu qui compte. */
function chooseSecondNote(first, middle, last) {
  const isReturning =
    isPlainNote(middle) &&
    getPitch(first) === getPitch(last) &&
    first.accidental === last.accidental;
  return isReturning ? { ...middle, prefix: last.prefix, length: last.length } : last;
}

/** Une noire devient un triolet ; une noire pointée, un triolet et une croche. */
function splitLongNote(score, note) {
  const [numerator, denominator] = readLength(note.length);
  const isDotted = numerator % 3 === 0;
  const ratio = numerator / denominator;
  if (ratio < 2 && !(isDotted && ratio > 1)) return null;
  const length = isDotted
    ? writeLength([numerator / 3, denominator])
    : writeLength([numerator, denominator * 2]);
  const first = TRIPLET + removeRoll(note.prefix) + writeHead(note) + length;
  const repeated = writeRepeated(note, length);
  const others = repeated + repeated + (isDotted ? ` ${repeated}` : "");
  const message = isDotted
    ? "La note pointée est devenue un triplet de 3 notes + 1 note : monte ou descends la note " +
      "du milieu si besoin."
    : "La note est devenue un triplet de 3 notes : monte ou descends la note du milieu si besoin.";
  return replaceFrom(
    score,
    score.selection.end,
    first,
    others + getSelectedEndSpace(score),
    message,
  );
}

function joinTwoNotes(score, note) {
  const { abc, notes } = score;
  const next = notes[getSelectedIndex(score) + 1];
  const nextNote = next && readNoteAt(abc, next);
  if (!isSimilarNote(score, note, next) || /\(\d/.test(nextNote.prefix)) {
    return warn(
      "Pour un triplet, touche une note longue (noire, noire pointée…) ou la 1re de 2 croches " +
        "qui se suivent dans la même mesure.",
    );
  }
  const [middle, last] = chooseTripletNotes(note, nextNote);
  const { length } = note;
  const first = TRIPLET + writeWithoutSuffix(note);
  const others =
    writeWithoutSuffix({ ...middle, prefix: "", length }) +
    writeWithoutSuffix({ ...last, prefix: nextNote.prefix, length }) +
    getEndSpace(getNoteText(abc, next));
  const message =
    "Les 2 croches sont devenues un triplet de 3 notes : retouche la note du milieu si besoin.";
  return replaceFrom(score, next.end, first, others, message);
}

/** Deux notes voisines : aller et retour ; sinon, la note du milieu fait un pas vers la 2e. */
function chooseTripletNotes(note, nextNote) {
  const pitch = getPitch(note);
  const gap = getPitch(nextNote) - pitch;
  if (gap === 0) return [{ ...note, accidental: nextNote.accidental }, nextNote];
  if (Math.abs(gap) === 1) return [nextNote, note];
  return [withPitch(note, pitch + Math.sign(gap)), nextNote];
}
