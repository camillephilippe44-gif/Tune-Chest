/**
 * Corrige les notes déjà écrites : écrire par-dessus remplace ; un crochet, une barre, un point, une
 * altération ou un 3 ajoutés après coup complètent (`add-signs.js`). Aucun accès à l'écran.
 */
import { fromFraction, getUnit, scaleLength } from "../../../../shared/abc/lengths.js";
import { writePitch } from "../../../../shared/abc/pitches.js";
import { getPitch, isRest, listHeads, readNote, withHeads, writeNote } from "../abc/notes.js";
import { getWrittenLength, readNoteAt } from "../abc/score.js";
import { getSpaceAfter, hasBeam } from "../operations/grouping.js";
import { addSign, TRIPLET } from "./add-signs.js";

/** Aussi près, on écrit sur la note et non à côté. */
const OVER = 0.95;
const QUARTER = 1 / 4;
const HALF = 1 / 2;
const TRIPLET_RATIO = 2 / 3;
const TOLERANCE = 1e-6;
const QUOTED_TEXT = /"[^"]*"/g;
/** Note griffonnée. */
const ERASED = null;

/** Note ou silence en ABC ; `signs` : altérations des `pitches`. */
export function writeItem({ isRest: isSilent, pitches, signs = [], length }, unit) {
  const heads = (pitches || []).map((pitch, index) => (signs[index] || "") + writePitch(pitch));
  const names = isSilent ? ["z"] : heads;
  return (names.length > 1 ? `[${names.join("")}]` : names[0]) + fromFraction(length, unit);
}

/**
 * `sights` : notes déjà écrites, de gauche à droite, en interlignes : `{ index, x, heads: [y] }`, où
 * `index` est leur place dans `score.notes`. `items` et `marks` : voir `readMusic`. Rend
 * `{ items, changes, unread }` : ce qui reste à écrire, les changements du texte
 * `{ start, end, text, gained }` (`gained` : durée gagnée), et le nombre de signes restés sans note.
 */
export function correctNotes(score, { items, marks, unread }, sights) {
  const { abc, notes } = score;
  const edited = new Map();
  const spaces = [];
  /** Les notes comme elles sont au fil des corrections. */
  const pen = {
    score,
    sights,
    read(sight) {
      if (edited.has(sight.index)) return edited.get(sight.index);
      return readNoteAt(abc, { ...notes[sight.index], end: notes[sight.index].textEnd });
    },
    write: (sight, note) => edited.set(sight.index, note),
    join: (start, end) => spaces.push({ start, end, text: "", gained: 0 }),
  };
  const left = items.filter((item) => item.isBar || !writeOver(pen, item, edited));
  const lost = marks.filter((mark) => !addSign(pen, mark) && mark.kind !== "dot");
  const changes = [...edited].map(([index, note]) => describeChange(score, notes[index], note));
  return { items: left, changes: [...changes, ...spaces], unread: unread + lost.length };
}

function writeOver(pen, item, edited) {
  const near = pen.sights
    .map((sight) => ({ sight, gap: Math.abs(sight.x - item.x) }))
    .filter(({ sight, gap }) => gap <= OVER && !edited.has(sight.index))
    .sort((a, b) => a.gap - b.gap);
  if (!near.length) return false;
  const [{ sight }] = near;
  const note = pen.read(sight);
  if (!note) return false;
  const filled = item.isBare && !isRest(note) ? fillHead(pen, note, item) : undefined;
  if (filled !== undefined) pen.write(sight, filled);
  else {
    // Sous une barre de croches, une queue sans crochet ne change que la hauteur.
    const isPlain = !item.isRest && item.length[0] / item.length[1] === QUARTER;
    const written = replaceNote(pen, note, item);
    const isKept = isPlain && isBeamed(pen.score, sight.index);
    pen.write(sight, isKept ? { ...written, length: note.length } : written);
  }
  return true;
}

function isBeamed({ abc, notes }, index) {
  const isLinked = (first) =>
    notes[first + 1] &&
    getSpaceAfter(abc, notes, first) === "" &&
    hasBeam(abc, notes[first]) &&
    hasBeam(abc, notes[first + 1]);
  return Boolean((index && isLinked(index - 1)) || isLinked(index));
}

/** Les accords et le début d'un triolet restent ; les ornements s'en vont avec la note. */
export function replaceNote({ score }, { prefix }, item) {
  const kept = item.isRest
    ? (prefix.match(QUOTED_TEXT) || []).join("") + (TRIPLET.exec(prefix)?.[0] || "")
    : prefix;
  return readNote(kept + writeItem(item, getUnit(score.abc)));
}

/**
 * Un rond sans queue sur une note : il noircit une blanche, s'ajoute à la note, ou griffonne une note
 * déjà pleine. `undefined` : il la remplace.
 */
function fillHead({ score }, note, { length: [count, base], pitches: [pitch], signs }) {
  const length = getWrittenLength(score.abc, note);
  const isLong = length >= HALF - TOLERANCE;
  const isFilled = count / base === QUARTER;
  const heads = listHeads(note);
  if (heads.some((head) => getPitch(head) === pitch)) {
    if (!isFilled) return undefined;
    if (!isLong) return ERASED;
    return { ...note, length: scaleLength(note.length, 1, length >= 1 ? 4 : 2) };
  }
  if (isLong === isFilled) return undefined;
  const written = writePitch(pitch);
  const octave = written.slice(1);
  const added = { accidental: signs?.[0] || "", letter: written[0], octave, length: "" };
  return withHeads(
    note,
    [...heads, added].sort((a, b) => getPitch(a) - getPitch(b)),
  );
}

export function describeChange({ abc }, place, changed) {
  const { textStart: start, textEnd: end, length } = place;
  if (changed === ERASED) return { start, end, text: "", gained: -length, isErased: true };
  const before = getWrittenLength(abc, readNoteAt(abc, { textStart: start, end }));
  const ratio = changed.isInTriplet ? TRIPLET_RATIO : length / before || 1;
  const gained = getWrittenLength(abc, changed) * ratio - length;
  return { start, end, text: writeNote(changed), gained };
}
