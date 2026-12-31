/** Notes lues au stylet → texte ABC, à l'endroit où elles sont écrites. Aucun accès à l'écran. */
import { writePitch } from "../../../../shared/abc/pitches.js";
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { last } from "../../../../shared/lists.js";
import { applyEdits, getBarLength, warn } from "../abc/score.js";
import { regroup } from "../operations/grouping.js";

const TOLERANCE = 1e-6;
const BARS_PER_LINE = 4;

/**
 * `items` : `{ x, pitches, length, isJoined }` ou `{ x, isBar }`. `places` : ce qui est déjà écrit,
 * de gauche à droite, `{ x, position, isBar }`.
 */
export function writeMusic(score, items, places) {
  const groups = new Map();
  for (const item of items) {
    const index = places.filter(({ x }) => x < item.x).length;
    if (!groups.has(index)) groups.set(index, []);
    groups.get(index).push(item);
  }
  const edits = [...groups].map(([index, group]) => createEdit(score, group, index, places));
  const written = edits.filter(({ text }) => text);
  if (!written.length) return { message: "" };
  const abc = applyEdits(score.abc, written);
  const { start, text } = last(written);
  const shift = written.slice(0, -1).reduce((sum, edit) => sum + edit.text.length, 0);
  const end = start + shift + text.trimEnd().length;
  const count = items.filter(({ isBar }) => !isBar).length;
  return {
    abc,
    selection: count ? { start: end - 1, end } : null,
    followUps: items.some(({ isJoined }) => isJoined) ? [] : [regroup],
    message: describe(count),
  };
}

function describe(count) {
  if (!count) return "Barre de mesure écrite.";
  return count === 1 ? "Note écrite." : `${count} notes écrites.`;
}

function createEdit(score, items, index, places) {
  const { abc, meter } = score;
  const unit = getUnit(abc);
  const previous = places[index - 1];
  const next = places[index];
  const start = previous ? previous.position : (next?.start ?? abc.trimEnd().length);
  // À la fin, la mesure se ferme toute seule quand elle est complète.
  const full = next ? 0 : getBarLength(meter);
  let filled = next ? 0 : measureLastBar(score);
  let barCount = next ? 0 : countBarsOnLine(abc);
  let isAfterBar = !previous || Boolean(previous.isBar);
  let text = "";
  items.forEach((item, position) => {
    if (item.isBar) {
      const isBeforeBar = next?.isBar && position === items.length - 1;
      if (!isAfterBar && !isBeforeBar) addBar();
      return;
    }
    text += writeOne(item, unit) + (item.isJoined ? "" : " ");
    isAfterBar = false;
    filled += item.length[0] / item.length[1];
    if (full && Math.abs(filled - full) < TOLERANCE) addBar();
  });
  const isFirst = !previous && !next;
  return { start, end: start, text: text && (isFirst ? "\n" : " ") + text };

  function addBar() {
    barCount++;
    const isLineFull = barCount >= BARS_PER_LINE && !next;
    text = `${text.trimEnd()} |${isLineFull ? "\n" : " "}`;
    if (isLineFull) barCount = 0;
    isAfterBar = true;
    filled = 0;
  }
}

function writeOne({ pitches, length }, unit) {
  const names = pitches.map(writePitch);
  const head = names.length > 1 ? `[${names.join("")}]` : names[0];
  return head + fromFraction(length, unit);
}

/** Durée déjà écrite après la dernière barre, en rondes. */
function measureLastBar({ abc, notes }) {
  const music = abc.trimEnd();
  const barEnd = music.replace(/"[^"]*"/g, (text) => "_".repeat(text.length)).lastIndexOf("|");
  return notes.filter(({ start }) => start > barEnd).reduce((sum, { length }) => sum + length, 0);
}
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
