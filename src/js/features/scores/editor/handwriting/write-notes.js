/** Notes posées ou effacées au stylet → texte ABC, dans les mesures déjà là. Sans écran. */
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { writePitch } from "../../../../shared/abc/pitches.js";
import { applyEdits, findNoteIndex, selectNote } from "../abc/score.js";
import { writeGraceBefore } from "../operations/grace.js";
import { moveSelection } from "../operations/grouping.js";
import { writeMarkSign } from "../operations/marks.js";
import {
  completeMeasure,
  findMeasure,
  isBlank,
  listMeasures,
  readMeasure,
  settleMeasure,
} from "./measures.js";

const writeOrnament = ({ action, value }, pitch) => {
  if (action === "toggleRoll") return "~";
  return action === "toggleGrace" ? writeGraceBefore(pitch, value) : writeMarkSign(value);
};

/** Note ou silence en ABC. */
const writeItem = ({ isRest, pitch, accidental = "", length, triplet, ornaments = [] }, unit) =>
  (triplet === 0 ? "(3" : "") +
  ornaments.map((ornament) => writeOrnament(ornament, pitch)).join("") +
  (isRest ? "z" : accidental + writePitch(pitch)) +
  fromFraction(length, unit);

/**
 * `items` : notes `{ x, pitch, accidental, length, isRest, triplet, isFree }`, de gauche à droite
 * (`triplet` : place dans un triolet, 0 à 2 ; `isFree` : durée pas choisie). `places` : ce qui est
 * écrit, `{ x, index, position, isBar }`. `erased` : numéros des notes effacées.
 *
 * `chosen` (note posée) ou `chosenIndex` : note à choisir ensuite ; sinon, la dernière écrite. Rend
 * `{ result, numbers }` : `numbers`, les mesures touchées.
 */
export function writeNotes(score, items, places, { erased = [], isAuto, chosen, chosenIndex }) {
  const { abc, notes } = score;
  const unit = getUnit(abc);
  const targets = items.map((item) => findPlace(score, places, item));
  const touched = [...targets.map(({ near }) => near), ...erased];
  const numbers = [...new Set(touched.map((index) => findMeasure(score, index)))].sort(
    (a, b) => b - a,
  );
  const before = new Map(numbers.map((number) => [number, readMeasure(score, number)]));

  const edits = erased.map((index) => {
    const { textStart: start, textEnd: end, length } = notes[index];
    const sixteenths = Math.max(1, Math.round(length * 16));
    return { start, end, text: `x${fromFraction([sixteenths, 16], unit)}` };
  });
  const groups = new Map();
  items.forEach((item, order) => {
    const { position, isFirst } = targets[order];
    if (!groups.has(position)) groups.set(position, { start: position, end: position, text: "" });
    const group = groups.get(position);
    item.edit = group;
    item.offset = group.text.length + (isFirst ? 0 : 1);
    group.text += isFirst ? `${writeItem(item, unit)} ` : ` ${writeItem(item, unit)}`;
  });
  edits.push(...groups.values());

  const indexes = [];
  // De la dernière mesure à la première : les numéros des notes d'avant ne bougent pas.
  const settle = numbers.map((number) => (changed) => {
    const { total, blanks } = before.get(number);
    const own = indexes.filter((index) => findMeasure(changed, index) === number);
    return settleMeasure(changed, number, {
      capacity: total,
      hadBlanks: blanks.length > 0 || erased.length > 0,
      isAuto,
      near: own[0] ?? null,
      chosen: indexes.filter((_, order) => !items[order].isFree),
    });
  });
  const result = {
    abc: applyEdits(abc, edits),
    selection: chosenIndex == null ? null : moveSelection(selectNote(notes[chosenIndex]), edits),
    followUps: [findWritten, ...settle],
    message: describe(items.length),
  };
  return { result, numbers };

  /** Retient le numéro de chaque note écrite, et choisit celle qu'il faut. */
  function findWritten(changed) {
    for (const { edit, offset } of items) {
      const shift = edits
        .filter((other) => other !== edit && other.start < edit.start)
        .reduce((sum, { start, end, text }) => sum + text.length - (end - start), 0);
      indexes.push(findNoteIndex(changed.notes, edit.start + shift + offset));
    }
    const order = chosen ? items.findIndex(({ posed }) => posed === chosen) : items.length - 1;
    const isKept = chosenIndex != null || order < 0;
    return isKept ? null : { selection: selectNote(changed.notes[indexes[order]]) };
  }
}

/** Où écrire cette note : après celle qui précède, ou au début de la mesure. `near` : une voisine. */
function findPlace({ notes }, places, { x }) {
  const before = places.filter((place) => place.x < x);
  const previous = before[before.length - 1];
  if (previous && !previous.isBar) return { position: previous.position, near: previous.index };
  const next = previous ? notes.findIndex(({ start }) => start >= previous.position - 1) : 0;
  if (next >= 0) return { position: notes[next].textStart, near: next, isFirst: true };
  // Après la dernière barre : dans la dernière mesure.
  const written = before.filter(({ isBar }) => !isBar);
  const { index } = written[written.length - 1] || { index: notes.length - 1 };
  return { position: notes[index].textEnd, near: index };
}

function describe(count) {
  if (!count) return "Effacé.";
  return count === 1 ? "Note écrite." : `${count} notes écrites.`;
}

/**
 * Complète les mesures commencées, de la dernière à la première, une fois la suite écrite ; `isOver` :
 * on arrête d'écrire, la dernière mesure du morceau se complète aussi.
 */
export const completeMeasures = (numbers, { isOver = false } = {}) =>
  [...numbers]
    .sort((a, b) => b - a)
    .map((number) => (score) => {
      if (number >= listMeasures(score).length) return null;
      const { last } = readMeasure(score, number);
      const next = score.notes.slice(last + 1);
      const isLeft = next.some((place) => !isBlank(score, place)) || (isOver && !next.length);
      return isLeft ? completeMeasure(score, number) : null;
    });
