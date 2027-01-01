/** Notes posées au stylet → texte ABC, à l'endroit où elles sont écrites. Aucun accès à l'écran. */
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { writePitch } from "../../../../shared/abc/pitches.js";
import { last } from "../../../../shared/lists.js";
import { applyEdits, getBarLength } from "../abc/score.js";
import { regroupBars } from "../operations/grouping.js";

const TOLERANCE = 1e-6;
const BARS_PER_LINE = 4;
const TRIPLET_RATIO = 2 / 3;

/** Note ou silence en ABC. */
const writeItem = ({ isRest, pitch, accidental = "", length }, unit) =>
  (isRest ? "z" : accidental + writePitch(pitch)) + fromFraction(length, unit);

/**
 * `items` : notes `{ x, pitch, accidental, length, triplet }` (`triplet` : place dans un triolet, 0 à
 * 2), silences `{ x, isRest, length }` et barres `{ x, isBar }`. `places` : ce qui est déjà écrit, de
 * gauche à droite, `{ x, position, isBar }`. `changes` : notes effacées, barres changées ou effacées,
 * `{ start, end, text, gained, isErased }` (`gained` : durée gagnée).
 */
export function writeMusic(score, items, places, changes = []) {
  const groups = new Map();
  for (const item of items) {
    const index = places.filter(({ x }) => x < item.x).length;
    if (!groups.has(index)) groups.set(index, []);
    groups.get(index).push(item);
  }
  const gained = measureGained(score, changes);
  const added = [...groups].map(([index, group]) =>
    createEdit(score, group, { index, places, gained }),
  );
  const edits = [...changes, ...added.filter(({ text }) => text)];
  if (!edits.length) return { message: "" };
  const count = items.filter(({ isBar }) => !isBar).length;
  const range = getRange(edits);
  return {
    abc: applyEdits(score.abc, edits),
    selection: selectWritten(edits),
    followUps: [(written) => regroupBars(written, range)],
    message: describe(count, changes),
  };
}

/** Ce qui a changé, dans le nouveau texte : d'une note avant à une note après. */
function getRange(edits) {
  const start = Math.min(...edits.map((edit) => edit.start));
  const gained = edits.reduce((sum, edit) => sum + edit.text.length - (edit.end - edit.start), 0);
  return { start: start - 1, end: Math.max(...edits.map(({ end }) => end)) + gained + 1 };
}

/** Choisit la dernière note écrite ou corrigée. */
function selectWritten(edits) {
  const notes = edits.filter(({ text }) => /[A-Ga-gz]/.test(text));
  if (!notes.length) return null;
  const chosen = notes.reduce((best, edit) => (edit.start >= best.start ? edit : best));
  const shift = edits
    .filter((edit) => edit !== chosen && edit.start < chosen.start)
    .reduce((sum, { start, end, text }) => sum + text.length - (end - start), 0);
  const end = chosen.start + shift + chosen.text.replace(/[\s|]+$/, "").length;
  return { start: end - 1, end };
}

function describe(count, changes) {
  if (changes.length && !count) {
    return changes.every(({ isErased }) => isErased) ? "Effacé." : "Corrigé.";
  }
  if (!count) return "Barre de mesure écrite.";
  return count === 1 ? "Note écrite." : `${count} notes écrites.`;
}

function createEdit(score, items, { index, places, gained }) {
  const { abc, meter } = score;
  const unit = getUnit(abc);
  const previous = places[index - 1];
  const next = places[index];
  const start = previous ? previous.position : (next?.start ?? abc.trimEnd().length);
  // À la fin, la mesure se ferme toute seule dès qu’elle est complète, ou trop longue.
  const full = next ? 0 : getBarLength(meter);
  let filled = next ? 0 : measureLastBar(score) + gained;
  // Les espaces et le retour à la ligne de la fin sont repris, pour ne pas s'accumuler.
  const isAtEnd = !next && !abc.slice(start).trim();
  const isLineFull = Boolean(previous?.isBar) && countBarsOnLine(abc) >= BARS_PER_LINE;
  const isNewLine = isAtEnd && (isLineFull || abc.slice(start).includes("\n"));
  let barCount = next || isNewLine ? 0 : countBarsOnLine(abc);
  let isAfterBar = !previous || Boolean(previous.isBar);
  let text = "";
  if (!isAfterBar && isFull() && !items[0].isBar) addBar();
  items.forEach((item, position) => {
    if (item.isBar) {
      const isBeforeBar = next?.isBar && position === items.length - 1;
      if (!isAfterBar && !isBeforeBar) addBar();
      return;
    }
    const isInTriplet = item.triplet != null;
    text += `${item.triplet === 0 ? "(3" : ""}${writeItem(item, unit)} `;
    isAfterBar = false;
    filled += (item.length[0] / item.length[1]) * (isInTriplet ? TRIPLET_RATIO : 1);
    if (isFull()) addBar();
  });
  const isFirst = !previous && !next;
  const end = isAtEnd && text ? abc.length : start;
  return { start, end, text: text && (isFirst || isNewLine ? "\n" : " ") + text };

  function isFull() {
    return full > 0 && filled > full - TOLERANCE;
  }
  function addBar() {
    barCount++;
    const isLineOver = barCount >= BARS_PER_LINE && !next;
    text = `${text.trimEnd()} |${isLineOver ? "\n" : " "}`;
    if (isLineOver) barCount = 0;
    isAfterBar = true;
    filled = 0;
  }
}

/** Où commence la dernière mesure. */
function findLastBar(abc) {
  const music = abc.trimEnd();
  return music.replace(/"[^"]*"/g, (text) => "_".repeat(text.length)).lastIndexOf("|");
}
/** Durée déjà écrite après la dernière barre, en rondes ; et celle que les corrections y ajoutent. */
const measureLastBar = ({ abc, notes }) =>
  notes
    .filter(({ start }) => start > findLastBar(abc))
    .reduce((sum, { length }) => sum + length, 0);
const measureGained = ({ abc }, changes) =>
  changes
    .filter(({ start }) => start > findLastBar(abc))
    .reduce((sum, { gained }) => sum + gained, 0);
const countBarsOnLine = (abc) => (last(abc.trimEnd().split("\n")).match(/\|+/g) || []).length;

/** Changements qui effacent une note, ou une barre (`listBars`). */
export const eraseNote = ({ textStart: start, textEnd: end, length }) => ({
  ...{ start, end, text: "" },
  gained: -length,
  isErased: true,
});
export const eraseBar = ({ start, position }) => ({
  ...{ start, end: position, text: " " },
  gained: 0,
  isErased: true,
});
