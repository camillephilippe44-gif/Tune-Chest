/** Mode Auto : remet juste une mesure écrite, en changeant la durée de ses notes. Sans écran. */
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { hasBarLine, writeNote } from "../abc/notes.js";
import { applyEdits, findBar, getBarLength, isCompound, readNoteAt } from "../abc/score.js";
import { moveSelection, regroupBars } from "../operations/grouping.js";
import { shareBar } from "./rhythm.js";

const TRIPLET = /\(3(?::\d*){0,2}/;
const TRIPLET_COUNT = 3;
const PER_WHOLE = 8;
const TOLERANCE = 1e-6;

const sum = (notes) => notes.reduce((total, { length }) => total + length, 0);

/** Une barre suit-elle cette mesure, et a-t-elle la bonne durée ? */
export function inspectBar(score, index) {
  const { abc, notes, meter } = score;
  const { first, last } = findBar(score, index);
  const after = abc.slice(notes[last].textEnd, notes[last + 1]?.textStart ?? abc.length);
  const gap = sum(notes.slice(first, last + 1)) - getBarLength(meter);
  return { first, last, isClosed: hasBarLine(after), isFull: Math.abs(gap) < TOLERANCE };
}

/**
 * Remet juste la mesure de la note `index`. `fixed` : numéros des notes dont la durée a été choisie ;
 * `near` : numéro de la note retouchée. Rend `null` si rien ne change.
 */
export function balanceBar(score, index, { fixed, near = null }) {
  const { abc, notes, meter, selection } = score;
  if (!meter || !notes[index]) return null;
  const { first, last, isClosed, isFull } = inspectBar(score, index);
  if (!isClosed || isFull) return null;
  const parts = listParts(score, first, last, fixed);
  const place = near == null ? null : parts.findIndex(({ until }) => near <= until);
  const lengths = shareBar(parts, getBarLength(meter) * PER_WHOLE, {
    isCompound: isCompound(meter),
    near: place,
  });
  if (!lengths) return null;
  const edits = parts.flatMap(({ note, place: written, length, isFixed }, position) => {
    if (isFixed || lengths[position] === length) return [];
    const text = fromFraction([lengths[position] * 2, PER_WHOLE * 2], getUnit(abc));
    const { textStart: start, textEnd: end } = written;
    return [{ start, end, text: writeNote({ ...note, length: text }) }];
  });
  if (!edits.length) return null;
  const range = { start: notes[first].start, end: notes[last].textEnd };
  return {
    abc: applyEdits(abc, edits),
    selection: moveSelection(selection, edits),
    followUps: [(changed) => regroupBars(changed, range)],
  };
}

/** Notes de la mesure, en croches ; un triolet entier ne fait qu'une part, qui ne bouge pas. */
function listParts({ abc, notes }, first, last, fixed) {
  const parts = [];
  for (let index = first; index <= last; index++) {
    const place = notes[index];
    const note = readNoteAt(abc, { ...place, end: place.textEnd });
    if (note && TRIPLET.test(note.prefix)) {
      const until = Math.min(last, index + TRIPLET_COUNT - 1);
      const length = sum(notes.slice(index, until + 1)) * PER_WHOLE;
      parts.push({ length, isFixed: true, until });
      index = until;
    } else {
      const length = Number((place.length * PER_WHOLE).toFixed(6));
      parts.push({ note, place, length, isFixed: !note || fixed.has(index), until: index });
    }
  }
  return parts;
}
