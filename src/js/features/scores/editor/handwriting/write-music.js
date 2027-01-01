/** Notes lues au stylet → texte ABC, à l'endroit où elles sont écrites. Aucun accès à l'écran. */
import { getUnit } from "../../../../shared/abc/lengths.js";
import { last } from "../../../../shared/lists.js";
import { applyEdits, getBarLength, warn } from "../abc/score.js";
import { regroup } from "../operations/grouping.js";
import { writeItem } from "./correct-notes.js";

const TOLERANCE = 1e-6;
const BARS_PER_LINE = 4;
const TRIPLET_RATIO = 2 / 3;

/**
 * `items` : notes `{ x, pitches, signs, length, isJoined, triplet }`, silences `{ x, isRest, length }`
 * et barres `{ x, isBar }`. `places` : ce qui est déjà écrit, de gauche à droite,
 * `{ x, position, isBar }`. `changes` : corrections des notes déjà écrites (`correct-notes.js`).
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
  const isLinked =
    items.some(({ isJoined }) => isJoined) ||
    changes.some(({ text, gained: more }) => !text && !more);
  return {
    abc: applyEdits(score.abc, edits),
    selection: selectWritten(edits),
    followUps: isLinked ? [] : [regroup],
    message: describe(count, changes),
  };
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
  // À la fin, la mesure se ferme toute seule quand elle est complète.
  const full = next ? 0 : getBarLength(meter);
  let filled = next ? 0 : measureLastBar(score) + gained;
  let barCount = next ? 0 : countBarsOnLine(abc);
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
    const isStuck = item.isJoined || (isInTriplet && item.triplet < 2);
    text += (item.triplet === 0 ? "(3" : "") + writeItem(item, unit) + (isStuck ? "" : " ");
    isAfterBar = false;
    filled += (item.length[0] / item.length[1]) * (isInTriplet ? TRIPLET_RATIO : 1);
    if (isFull()) addBar();
  });
  const isFirst = !previous && !next;
  return { start, end: start, text: text && (isFirst ? "\n" : " ") + text };

  function isFull() {
    return full > 0 && Math.abs(filled - full) < TOLERANCE;
  }
  function addBar() {
    barCount++;
    const isLineFull = barCount >= BARS_PER_LINE && !next;
    text = `${text.trimEnd()} |${isLineFull ? "\n" : " "}`;
    if (isLineFull) barCount = 0;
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
const countBarsOnLine = (abc) => last(abc.trimEnd().split("\n")).split("|").length - 1;

/** Notes et barres griffonnées. */
export function eraseMusic(score, notes, bars) {
  if (!notes.length && !bars.length) return warn("Rien à effacer ici.");
  const edits = notes.length
    ? notes.map(({ textStart, end }) => ({ start: textStart, end, text: "" }))
    : bars.map(({ start, position }) => ({ start, end: position, text: " " }));
  return {
    abc: applyEdits(score.abc, edits),
    selection: null,
    message: notes.length > 1 ? `${notes.length} notes effacées.` : "Effacé.",
  };
}
