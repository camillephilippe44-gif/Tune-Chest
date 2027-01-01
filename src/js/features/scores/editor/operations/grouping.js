/** Ligatures : en ABC, deux notes collées sont reliées, deux notes séparées ne le sont pas. */
import {
  applyEdits,
  areInSameBar,
  findBar,
  findNoteIndex,
  getBarLength,
  getWrittenLength,
  isCompound,
  readNoteAt,
} from "../abc/score.js";

const HALF = 1 / 2;
const QUARTER = 1 / 4;
const SIXTEENTH = 1 / 16;
const TOLERANCE = 1e-6;
const TRIPLET_START = /\(3(?::\d*){0,2}/;
const TRIPLET_COUNT = 3;

const isThreeEight = (meter) => meter?.num === 3 && meter.den === 8;

/** Durée d'un groupe de croches : 3 croches en ternaire, 4 en 4/4, 2 sinon. */
export function getGroupLength(meter) {
  if (isCompound(meter) || isThreeEight(meter)) return 3 / 8;
  return getBarLength(meter) === 1 ? HALF : QUARTER;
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
  const edits = listGroupEdits(score, findBar(score, findNearestIndex(notes, target)));
  if (!edits.length) return null;
  return { abc: applyEdits(abc, edits), selection: moveSelection(selection, edits) };
}

/** La même chose pour toutes les mesures entre deux endroits du texte. */
export function regroupBars(score, { start, end }) {
  const { abc, notes, selection, meter } = score;
  if (!meter || !notes.length) return null;
  const edits = [];
  const until = findNearestIndex(notes, end);
  for (let index = Math.max(0, findNearestIndex(notes, start) - 1); index <= until;) {
    const bar = findBar(score, index);
    edits.push(...listGroupEdits(score, bar));
    index = bar.last + 1;
  }
  if (!edits.length) return null;
  return { abc: applyEdits(abc, edits), selection: moveSelection(selection, edits) };
}

/**
 * Changements entre deux notes d'une mesure. `length` : durée d'un groupe ; sans elle, celle du
 * chiffrage. `isPartial` : ce n'est qu'un morceau de mesure, compté depuis sa première note.
 */
export function listGroupEdits({ abc, notes, meter }, { first, last }, { length, isPartial } = {}) {
  const lengths = notes.slice(first, last + 1).map((note) => note.length);
  const total = lengths.reduce((sum, one) => sum + one, 0);
  const barLength = getBarLength(meter);
  const isPickup = !isPartial && first === 0 && total <= barLength / 2 + TOLERANCE;

  const edits = [];
  const origin = isPickup ? barLength - total : 0;
  let time = origin;
  for (let index = first; index < last; index++) {
    const start = time;
    time += lengths[index - first];
    const space = getSpaceAfter(abc, notes, index);
    if (space == null) continue;
    const groupLength = length ?? getLengthAt(lengths, origin, start, meter);
    const isJoined = isTogether(abc, notes, index) ?? !isGroupEnd(start, time, groupLength);
    const canBeJoined = hasBeam(abc, notes[index]) && hasBeam(abc, notes[index + 1]);
    const text = canBeJoined && isJoined ? "" : " ";
    const edit = { start: notes[index].textEnd, end: notes[index + 1].textStart, text };
    if (space !== text) edits.push(edit);
  }
  return edits;
}

/** Des doubles-croches dans une demi-mesure de 4 croches : un groupe par temps, plus lisible. */
function getLengthAt(lengths, origin, start, meter) {
  const groupLength = getGroupLength(meter);
  if (groupLength !== HALF) return groupLength;
  const group = Math.floor(start / HALF + TOLERANCE);
  let time = origin;
  const hasSixteenth = lengths.some((length) => {
    const isInGroup = Math.floor(time / HALF + TOLERANCE) === group;
    time += length;
    return isInGroup && length <= SIXTEENTH + TOLERANCE;
  });
  return hasSixteenth ? QUARTER : HALF;
}

/** Espace écrite entre une note et la suivante ; `null` s'il y a autre chose, comme une barre. */
export function getSpaceAfter(abc, notes, index) {
  const space = abc.slice(notes[index].textEnd, notes[index + 1].textStart);
  return /^[ \t]*$/.test(space) ? space : null;
}

/** Croche ou plus courte, même pointée ; pas un silence. */
export function hasBeam(abc, note) {
  const written = readNoteAt(abc, note);
  return !note.isRest && Boolean(written) && getWrittenLength(abc, written) < QUARTER - TOLERANCE;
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

export function moveSelection(selection, edits) {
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
