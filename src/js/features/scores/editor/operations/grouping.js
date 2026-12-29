/** Ligatures : en ABC, deux notes collées sont reliées, deux notes séparées ne le sont pas. */
import { hasBarLine } from "../abc/notes.js";
import {
  applyEdits,
  areInSameBar,
  findBar,
  findNoteIndex,
  getBarLength,
  getWrittenLength,
  isCompound,
  readNoteAt,
  warn,
} from "../abc/score.js";

const EIGHTH = 1 / 8;
const TOLERANCE = 1e-6;
const TRIPLET_START = /\(3(?::\d*){0,2}/;
const TRIPLET_COUNT = 3;

const isThreeEight = (meter) => meter?.num === 3 && meter.den === 8;

/** Durée d'un groupe de croches : 3 croches en ternaire, 4 en 4/4, 2 sinon. */
export function getGroupLength(meter) {
  if (isCompound(meter) || isThreeEight(meter)) return 3 / 8;
  return getBarLength(meter) === 1 ? 1 / 2 : 1 / 4;
}

/**
 * Relie et sépare les notes de la mesure comme le veut le chiffrage. Un triolet reste entier et à
 * part : pris dans une plus longue barre, il serait surmonté d'un crochet penché.
 * `position` : dans la mesure à revoir ; sinon celle de la note choisie. Rend `null` si rien ne change.
 */
export function regroup(score, position = null) {
  const { abc, notes, selection, meter } = score;
  const target = position ?? (selection && !selection.isRange ? selection.start : null);
  if (target == null || !meter || !notes.length) return null;
  const { first, last } = findBar(score, findNearestIndex(notes, target));
  const lengths = notes.slice(first, last + 1).map(({ length }) => length);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const barLength = getBarLength(meter);
  const isPickup = first === 0 && total <= barLength / 2 + TOLERANCE;

  const groupLength = getGroupLength(meter);
  const edits = [];
  let time = isPickup ? barLength - total : 0;
  for (let index = first; index < last; index++) {
    const start = time;
    time += lengths[index - first];
    const [note, next] = [notes[index], notes[index + 1]];
    const space = abc.slice(note.textEnd, next.textStart);
    if (!/^[ \t]*$/.test(space)) continue;
    const areShort = [note, next].every(
      ({ length, isRest }) => length <= EIGHTH + TOLERANCE && !isRest,
    );
    const isJoined = isTogether(abc, notes, index) ?? !isGroupEnd(start, time, groupLength);
    const text = areShort && isJoined ? "" : " ";
    if (space !== text) edits.push({ start: note.textEnd, end: next.textStart, text });
  }
  if (!edits.length) return null;
  return { abc: applyEdits(abc, edits), selection: moveSelection(selection, edits) };
}

/** `true` dans un triolet, `false` à son début ou à sa fin ; ailleurs, `null` : le temps décide. */
function isTogether(abc, notes, index) {
  const isStart = (note) => Boolean(note) && TRIPLET_START.test(abc.slice(note.start, note.end));
  for (let place = 0; place < TRIPLET_COUNT; place++) {
    if (isStart(notes[index - place])) return place < TRIPLET_COUNT - 1;
  }
  return isStart(notes[index + 1]) ? false : null;
}

function findNearestIndex(notes, position) {
  const index = findNoteIndex(notes, position);
  if (index >= 0) return index;
  const next = notes.findIndex(({ start }) => start >= position);
  return next < 0 ? notes.length - 1 : next;
}

/** Un groupe finit quand le temps tombe sur une limite, ou la dépasse. */
function isGroupEnd(start, end, groupLength) {
  const groups = end / groupLength;
  const isOnLimit = Math.abs(groups - Math.round(groups)) < TOLERANCE;
  return (
    isOnLimit || Math.floor(start / groupLength + TOLERANCE) !== Math.floor(groups + TOLERANCE)
  );
}

function moveSelection(selection, edits) {
  if (!selection) return selection;
  const move = (position) =>
    edits
      .filter(({ end }) => end <= position)
      .reduce((moved, { start, end, text }) => moved + text.length - (end - start), position);
  return { ...selection, start: move(selection.start), end: move(selection.end) };
}

/** Durée des notes déjà reliées à la note `index`, elle comprise. */
export function measureGroup({ abc, notes }, index) {
  let length = 0;
  for (let position = index; position >= 0; position--) {
    const note = readNoteAt(abc, notes[position]);
    if (!note) break;
    length += getWrittenLength(abc, note);
    const previous = notes[position - 1];
    if (!previous) break;
    const space = abc.slice(previous.textEnd, notes[position].textStart);
    if (/[\s|]/.test(space)) break;
  }
  return length;
}

/** Vrai si la mesure est complète à la note choisie. */
export function isBarFull(score) {
  const { abc, notes, meter, selection } = score;
  if (!selection || !meter) return false;
  let length = 0;
  for (let index = findNoteIndex(notes, selection.start); index >= 0; index--) {
    length += notes[index].length;
    if (index && !areInSameBar(abc, notes[index - 1], notes[index])) break;
  }
  return Math.abs(length - getBarLength(meter)) < TOLERANCE;
}

/** Relie la note choisie à la suivante, ou les sépare. */
export function toggleBeam({ abc, notes, selection }) {
  if (!selection) return null;
  const next = notes[findNoteIndex(notes, selection.start) + 1];
  if (!next) return warn("Il n’y a pas de note après.");
  if (hasBarLine(abc.slice(selection.start, next.start))) {
    return warn("La note suivante est dans une autre mesure.");
  }
  const space = /\s*$/.exec(abc.slice(selection.start, next.start))[0];
  const edit = { start: next.start - space.length, end: next.start, text: space ? "" : " " };
  return {
    abc: applyEdits(abc, [edit]),
    selection,
    message: space ? "Notes reliées par une barre." : "Notes séparées.",
  };
}
