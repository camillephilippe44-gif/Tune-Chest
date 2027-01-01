/**
 * Ajoute un signe à une note déjà écrite : altération, point, crochet, queue, barre, triolet. Chaque
 * fonction rend `true` si une note l'a pris. `pen` : voir `correct-notes.js`. Aucun accès à l'écran.
 */
import { isSameLength, readLength, scaleLength } from "../../../../shared/abc/lengths.js";
import { isRest, listHeads, withHeads } from "../abc/notes.js";
import { areInSameBar, getWrittenLength } from "../abc/score.js";
import { getSpaceAfter } from "../operations/grouping.js";
import { findAltered, findTriplet, isDotOf } from "./attach-signs.js";

export const TRIPLET = /\(\d(?::\d*){0,2}/;
const HEAD_SIDE = 0.65;
/** Où tombent un crochet, une barre ou une queue, autour du rond. */
const FLAG_SIDE = [-1.2, 2.2];
const TAIL_DISTANCE = [1.1, 5.5];
const BEAM_SIDE = 1;
const STEM_SIDE = 1.1;
const STEM_DISTANCE = 1.2;
const [WHOLE, HALF, QUARTER] = [1, 1 / 2, 1 / 4];

const isBetween = (value, [least, most]) => value >= least && value <= most;
const isNearHead = (sight, test) => sight.heads.some(test);

export const addSign = (pen, mark) => SIGNS[mark.kind](pen, mark);

const SIGNS = {
  accidental(pen, mark) {
    const altered = findAltered(mark, pen.sights);
    const note = altered && pen.read(altered.note);
    if (!note) return false;
    const heads = listHeads(note).map((head, index) =>
      index === altered.index ? { ...head, accidental: mark.sign } : head,
    );
    pen.write(altered.note, withHeads(note, heads));
    return true;
  },

  dot(pen, { box }) {
    const sight = pen.sights.find(({ x, heads }) =>
      (heads.length ? heads : [box.y]).some((y) => isDotOf(box, { right: x + HEAD_SIDE, y })),
    );
    return change(pen, sight, (note) =>
      readLength(note.length)[0] % 3 ? scaleLength(note.length, 3, 2) : null,
    );
  },

  flag(pen, { box }) {
    const near = pen.sights.filter(
      (sight) =>
        isBetween(box.x - sight.x, FLAG_SIDE) &&
        isNearHead(sight, (y) => isBetween(Math.abs(box.y - y), TAIL_DISTANCE)),
    );
    const [sight] = near.sort((a, b) => Math.abs(box.left - a.x) - Math.abs(box.left - b.x));
    return change(pen, sight, (note) => halve(pen, note));
  },

  stem(pen, { x, top, bottom }) {
    const sight = pen.sights.find(
      (one) =>
        Math.abs(one.x - x) < STEM_SIDE &&
        isNearHead(one, (y) => Math.min(Math.abs(top - y), Math.abs(bottom - y)) < STEM_DISTANCE),
    );
    return change(pen, sight, (note) =>
      isSameLength(getWrittenLength(pen.score.abc, note), WHOLE)
        ? scaleLength(note.length, 1, 2)
        : null,
    );
  },

  beam(pen, { box }) {
    const { abc, notes } = pen.score;
    const under = pen.sights.filter(
      (sight) =>
        isBetween(sight.x, [box.left - BEAM_SIDE, box.right + BEAM_SIDE]) &&
        isNearHead(sight, (y) => isBetween(Math.abs(box.y - y), TAIL_DISTANCE)),
    );
    const areTied = (sight, next) =>
      next.index === sight.index + 1 && areInSameBar(abc, notes[sight.index], notes[next.index]);
    const pairs = under.slice(1).map((next, index) => [under[index], next]);
    if (!pairs.length || !pairs.every(([sight, next]) => areTied(sight, next))) return false;
    const read = under.map(pen.read);
    if (read.some((note) => !note || getLength(pen, note) >= HALF)) return false;
    // Une barre de plus sur des croches déjà reliées : des doubles-croches.
    const areJoined = pairs.every(([{ index }]) => getSpaceAfter(abc, notes, index) === "");
    under.forEach((sight, index) => {
      const length = halve(pen, read[index]);
      const isLong = getLength(pen, read[index]) >= QUARTER;
      if (length != null && (isLong || areJoined)) pen.write(sight, { ...read[index], length });
    });
    for (const [{ index }, next] of pairs) {
      if (getSpaceAfter(abc, notes, index)) {
        pen.join(notes[index].textEnd, notes[next.index].textStart);
      }
    }
    return true;
  },

  triplet(pen, mark) {
    const { abc, notes } = pen.score;
    const isTriplet = ({ index }) =>
      notes[index].length < getWrittenLength(abc, readAt(index)) - 1e-6;
    const readAt = (index) => pen.read(pen.sights.find((sight) => sight.index === index));
    const isAllowed = (three) => {
      const read = three.map(pen.read);
      return (
        read.every((note) => note && !TRIPLET.test(note.prefix)) &&
        read.every((note) => isSameLength(getLength(pen, note), getLength(pen, read[0]))) &&
        three[2].index === three[0].index + 2 &&
        areInSameBar(abc, notes[three[0].index], notes[three[2].index]) &&
        !three.some(isTriplet)
      );
    };
    const three = findTriplet(mark, pen.sights, isAllowed);
    three?.forEach((sight, index) => {
      const note = pen.read(sight);
      const prefix = index ? note.prefix : `${note.prefix}(3`;
      pen.write(sight, { ...note, prefix, isInTriplet: true });
    });
    return Boolean(three);
  },
};

const getLength = ({ score }, note) => getWrittenLength(score.abc, note);

/** Moitié de la durée d'une noire ou d'une note plus courte ; `null` pour les autres. */
const halve = (pen, note) =>
  !isRest(note) && getLength(pen, note) < HALF ? scaleLength(note.length, 1, 2) : null;

/** `getChanged` rend la nouvelle durée écrite, ou `null`. */
function change(pen, sight, getChanged) {
  const note = sight && pen.read(sight);
  const length = note ? getChanged(note) : null;
  if (length == null) return false;
  pen.write(sight, { ...note, length });
  return true;
}
