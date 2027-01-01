/** Corrige au stylet une note ou une barre déjà dans la partition. Aucun accès à l'écran. */
import { fromFraction, getUnit, readLength, scaleLength } from "../../../../shared/abc/lengths.js";
import {
  getPitch,
  isChord,
  isPlainNote,
  isRest,
  listHeads,
  withHeads,
  withPitch,
} from "../abc/notes.js";
import { areInSameBar, getBarLength, readNoteAt, selectNote, warn } from "../abc/score.js";
import { editNote, moveNote } from "../operations/pitch.js";

const TRIPLET = "(3";
const TUPLET = /\(\d(?::\d*){0,2}/;
const TOLERANCE = 1e-6;
const BAR_LINE = /::|:*\[?\|+\]?:*/;
/** Toucher une barre passe de l'une à l'autre. */
const BAR_LINES = ["|", ":|", "|:", ":|:", "||"];

/**
 * La note touchée prend le signe choisi ; sans signe, la durée. Glissée, elle change seulement de
 * hauteur. `choice` : voir `pen-choices.js`, avec `length` en fraction
 * et `isFree` ; `steps` : degrés glissés ;
 * `pitch` : hauteur visée, pour un silence qui devient une note.
 */
export function correctWritten(score, index, { choice, steps, pitch }) {
  const chosen = { ...score, selection: selectNote(score.notes[index]), head: null };
  const result = choice.isTriplet
    ? toggleWrittenTriplet(chosen, index)
    : steps
      ? moveNote(chosen, steps)
      : editNote(chosen, (note) => change(score.abc, note, choice, pitch));
  if (!result || result.abc == null) return result;
  const corrected = { message: "Corrigé.", ...result };
  return choice.isAuto ? corrected : reopenLastBar(score, corrected);
}

function change(abc, note, choice, pitch) {
  const { length, accidental, isDotted, isFree, isRest: isSilent } = choice;
  // En Auto, sans durée choisie, la note garde la sienne.
  const chosen = isFree ? note.length : fromFraction(length, getUnit(abc));
  if (isSilent || isRest(note)) {
    const head = { prefix: note.prefix, suffix: note.suffix, length: chosen };
    if (isSilent) return { ...head, prefix: "", accidental: "", letter: "z", octave: "" };
    return withPitch(head, pitch, accidental);
  }
  if (isDotted) {
    const isAlready = readLength(note.length)[0] % 3 === 0;
    const [count, base] = isAlready ? [2, 3] : [3, 2];
    return { ...note, length: scaleLength(note.length, count, base) };
  }
  if (!accidental) return isFree ? note : { ...note, length: chosen };
  const heads = listHeads(note);
  const isOn = heads.every((head) => head.accidental === accidental);
  return withHeads(
    note,
    heads.map((head) => ({ ...head, accidental: isOn ? "" : accidental })),
  );
}

/** Trois notes de même durée, à partir de celle touchée ; ou retire le triolet qu'elle commence. */
function toggleWrittenTriplet(score, index) {
  const { abc, notes } = score;
  const places = notes.slice(index, index + 3);
  const three = places.map((place) => readNoteAt(abc, { ...place, end: place.textEnd }));
  const [first] = three;
  const setPrefix = (prefix) => editNote(score, (note) => ({ ...note, prefix }));
  if (first && TUPLET.test(first.prefix)) return setPrefix(first.prefix.replace(TUPLET, ""));
  const isInTriplet = [1, 2].some(
    (back) => notes[index - back] && TUPLET.test(readNoteAt(abc, notes[index - back])?.prefix),
  );
  const isPossible =
    three.length === 3 &&
    !isInTriplet &&
    three.every((note) => isPlainNote(note) && note.length === first.length) &&
    three.slice(1).every((note) => !TUPLET.test(note.prefix)) &&
    areInSameBar(abc, places[0], places[2]);
  if (!isPossible) return warn("Triolet : touche la 1re de trois notes de même durée.");
  return setPrefix(first.prefix + TRIPLET);
}

/** Hauteur d'une note écrite ; `null` pour un silence. */
export function getWrittenPitch({ abc, notes }, index) {
  const note = readNoteAt(abc, notes[index]);
  if (!note || isRest(note)) return null;
  return getPitch(isChord(note) ? listHeads(note)[0] : note);
}

/** Barre suivante : simple, fin de reprise, début, les deux, double. */
export function changeBar({ abc }, { start, position }) {
  const written = abc.slice(start, position);
  const [barLine] = BAR_LINE.exec(written) || [""];
  const next = BAR_LINES[(BAR_LINES.indexOf(barLine) + 1) % BAR_LINES.length];
  const text = barLine ? written.replace(barLine, next) : written;
  return { start, end: position, text, gained: 0 };
}

const LAST_BAR_LINE = /\s*\|\s*$/;
const measureLastBar = ({ abc, notes }) => {
  const end = abc.trimEnd().lastIndexOf("|");
  const before = abc.slice(0, end).lastIndexOf("|");
  return notes
    .filter(({ start }) => start > before && start < end)
    .reduce((sum, { length }) => sum + length, 0);
};

/**
 * La dernière mesure s'est fermée toute seule ; si la correction la raccourcit, elle se rouvre pour
 * que la suite la complète.
 */
export function reopenLastBar(score, result) {
  const full = getBarLength(score.meter);
  const wasFull = Math.abs(measureLastBar(score) - full) < TOLERANCE;
  if (!full || !wasFull || !LAST_BAR_LINE.test(score.abc)) return result;
  const reopen = (changed) => {
    if (!LAST_BAR_LINE.test(changed.abc) || measureLastBar(changed) > full - TOLERANCE) return null;
    return { abc: changed.abc.replace(LAST_BAR_LINE, " ") };
  };
  return { ...result, followUps: [...(result.followUps || []), reopen] };
}
