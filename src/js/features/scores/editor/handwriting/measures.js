/**
 * Mesures préparées : leurs notes, et les places libres, des silences invisibles écrits par
 * `shared/music/blank-bars.js`. Une mesure garde sa durée ; ce qui n'est pas écrit reste vide, à la
 * fin. Aucun accès à l'écran.
 */
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { last } from "../../../../shared/lists.js";
import { writeBlanks } from "../../../../shared/music/blank-bars.js";
import { writeNote } from "../abc/notes.js";
import {
  applyEdits,
  areInSameBar,
  findBar,
  getBarLength,
  isCompound,
  readNoteAt,
} from "../abc/score.js";
import { moveSelection, regroup } from "../operations/grouping.js";
import { listHabits } from "./habits.js";
import { shareBar } from "./rhythm.js";

const TRIPLET = /\(3(?::\d*){0,2}/;
const TRIPLET_COUNT = 3;
const PER_WHOLE = 8;
const TOLERANCE = 1e-6;
const PHRASE = 8;
/** Un découpage déjà écrit deux fois dans ce morceau passe avant les habitudes du rythme. */
const USUAL_HERE = 2;

const isSame = (a, b) => Math.abs(a - b) < TOLERANCE;
const readWhole = (abc, place) => readNoteAt(abc, { ...place, end: place.textEnd });

/** Silence invisible : une place libre. */
export const isBlank = ({ abc }, place) => readWhole(abc, place)?.letter === "x";

/** Première et dernière notes de chaque mesure. */
export function listMeasures(score) {
  const measures = [];
  for (let index = 0; index < score.notes.length;) {
    const bar = findBar(score, index);
    measures.push(bar);
    index = bar.last + 1;
  }
  return measures;
}
/** Numéro de la mesure d'une note. */
export const findMeasure = (score, index) =>
  listMeasures(score).findIndex(({ last: end }) => index <= end);

/** `written` et `blanks` : numéros des notes et des places libres ; durées en croches. */
export function readMeasure(score, number) {
  const { first, last: end } = listMeasures(score)[number];
  const all = Array.from({ length: end - first + 1 }, (_, index) => first + index);
  const measure = (indexes) =>
    indexes.reduce((total, index) => total + score.notes[index].length * PER_WHOLE, 0);
  const written = all.filter((index) => !isBlank(score, score.notes[index]));
  const blanks = all.filter((index) => !written.includes(index));
  const filled = measure(written);
  return { first, last: end, written, blanks, filled, total: filled + measure(blanks) };
}

const getFullLength = ({ meter }) => getBarLength(meter) * PER_WHOLE;
const regroupMeasure = (score, number) =>
  regroup(score, score.notes[listMeasures(score)[number].first].start);
/** Les numéros des mesures ne bougent pas ; les positions dans le texte, si. */
const finish = ({ abc, selection }, edits, number) =>
  edits.length
    ? {
        abc: applyEdits(abc, edits),
        selection: moveSelection(selection, edits),
        followUps: [(changed) => regroupMeasure(changed, number)],
      }
    : null;

/** Enlève des places libres, avec l'espace devant elles, sauf au début de la mesure. */
const removeBlanks = ({ abc, notes }, blanks) =>
  blanks.map((index) => {
    const { textStart, textEnd: end } = notes[index];
    const [space] = /[ \t]*$/.exec(abc.slice(0, textStart));
    const isFirst = !index || !areInSameBar(abc, notes[index - 1], notes[index]);
    return { start: isFirst ? textStart : textStart - space.length, end, text: "" };
  });

/**
 * Remet une mesure à sa durée après un geste. `capacity` : sa durée d'avant ; `hadBlanks` : elle
 * n'était pas finie. Les places libres suivent ; dans une mesure pleine, en Auto, les autres notes
 * s'ajustent. `near` : note touchée ; `chosen` : notes dont la durée vient d'être choisie.
 */
export function settleMeasure(score, number, { capacity, hadBlanks, isAuto, near, chosen = [] }) {
  const { written, filled, total } = readMeasure(score, number);
  const full = getFullLength(score);
  if (isAuto && full && written.length) {
    const isTooLong = filled > full + TOLERANCE;
    if (isTooLong || (!hadBlanks && isSame(capacity, full) && !isSame(total, full))) {
      const balanced = balance(score, number, { near, chosen });
      if (balanced) return balanced;
    }
  }
  return placeBlanks(score, number, Math.max(0, capacity - filled));
}

/** Met `length` croches de places libres à la fin de la mesure, et nulle part ailleurs. */
function placeBlanks(score, number, length) {
  const { abc, notes } = score;
  const { first, written, blanks } = readMeasure(score, number);
  const text = writeBlanks(length, getUnit(abc));
  const edits = removeBlanks(score, blanks);
  if (!written.length) {
    if (edits.length) Object.assign(edits[0], { start: notes[first].textStart, text });
  } else if (text) {
    const { textEnd: end } = notes[last(written)];
    edits.push({ start: end, end, text: ` ${text}` });
  }
  return finish(score, edits, number);
}

/** Une mesure commencée puis quittée se complète selon les habitudes du rythme. */
export function completeMeasure(score, number) {
  const { written, blanks, total } = readMeasure(score, number);
  if (!written.length || !blanks.length || !score.meter) return null;
  const removed = removeBlanks(score, blanks);
  // Levée : elle reste courte.
  if (!isSame(total, getFullLength(score))) return finish(score, removed, number);
  const changed = changeLengths(score, number, {
    isFixed: (index, length) => length !== 1,
    near: null,
  });
  return changed && finish(score, [...changed, ...removed], number);
}

function balance(score, number, { near, chosen }) {
  const edits = changeLengths(score, number, { isFixed: (index) => chosen.includes(index), near });
  const { blanks } = readMeasure(score, number);
  const removed = removeBlanks(score, blanks);
  return edits && finish(score, [...edits, ...removed], number);
}

/** Changements de durée qui remplissent la mesure, ou `null` si rien ne convient. */
function changeLengths(score, number, { isFixed, near }) {
  const { abc, meter } = score;
  const { written } = readMeasure(score, number);
  const parts = listParts(score, written, isFixed);
  const place = near == null ? null : parts.findIndex(({ until }) => near <= until);
  const lengths = guess(score, number, parts, place);
  if (!lengths) return null;
  return parts.flatMap(({ note, place: { textStart: start, textEnd: end }, length }, index) => {
    if (!note || isSame(lengths[index], length)) return [];
    const text = fromFraction([lengths[index] * 2, PER_WHOLE * 2], getUnit(abc));
    return [{ start, end, text: writeNote({ ...note, length: text }) }];
  });

  function guess() {
    const total = getFullLength(score);
    const isTernary = isCompound(meter);
    // Ce qui précède la note retouchée ne change pas, si une habitude le permet.
    const isLocked = (index) => parts[index].isFixed || (place != null && index < place);
    const isPossible = (pattern) =>
      pattern.every((length, index) => !isLocked(index) || isSame(length, parts[index].length));
    const usual = listHabits(readRhythm(abc), {
      count: parts.length,
      total,
      isCompound: isTernary,
      isEnding: isEnding(score, number),
    });
    const known = [...listUsualHere(score, number, parts.length), ...usual].find(isPossible);
    return known || shareBar(parts, total, { isCompound: isTernary, near: place });
  }
}

const readRhythm = (abc) => /^R:\s*(.+)$/m.exec(abc)?.[1].trim().toLowerCase();

/** Dernière mesure d'une partie de huit ; une levée ne compte pas. */
function isEnding(score, number) {
  const isPickup = readMeasure(score, 0).total < getFullLength(score) - TOLERANCE;
  return (number + (isPickup ? 0 : 1)) % PHRASE === 0;
}

/** Découpages déjà écrits plusieurs fois dans ce morceau, pour autant de notes. */
function listUsualHere(score, number, count) {
  if (isEnding(score, number)) return [];
  const full = getFullLength(score);
  const counts = new Map();
  listMeasures(score).forEach((_, other) => {
    const { written, blanks, filled } = readMeasure(score, other);
    const isUseful = other !== number && !blanks.length && isSame(filled, full);
    if (!isUseful || written.length !== count || isEnding(score, other)) return;
    const key = written.map((index) => score.notes[index].length * PER_WHOLE).join(" ");
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts]
    .filter(([, seen]) => seen >= USUAL_HERE)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key.split(" ").map(Number));
}

/** Notes de la mesure, en croches ; un triolet entier ne fait qu'une part, qui ne bouge pas. */
function listParts({ abc, notes }, written, isFixed) {
  const parts = [];
  for (let position = 0; position < written.length; position++) {
    const index = written[position];
    const place = notes[index];
    const note = readWhole(abc, place);
    if (note && TRIPLET.test(note.prefix)) {
      const group = written.slice(position, position + TRIPLET_COUNT);
      const length = group.reduce((total, one) => total + notes[one].length * PER_WHOLE, 0);
      parts.push({ place, length, isFixed: true, until: last(group) });
      position += group.length - 1;
    } else {
      const length = Number((place.length * PER_WHOLE).toFixed(6));
      parts.push({ note, place, length, isFixed: !note || isFixed(index, length), until: index });
    }
  }
  return parts;
}
