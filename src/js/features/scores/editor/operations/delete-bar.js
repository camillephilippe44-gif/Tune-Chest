/** Enlever une mesure entière, avec sa barre, et les mesures vides. */
import { isSectionEnd, joinGaps, readGap, writeGap } from "../abc/bar-lines.js";
import { getHeadEnd } from "../../../../shared/abc/measures.js";
import { applyEdits, areInSameBar, findBar, getSelectedIndex, warn } from "../abc/score.js";

/** Barres écrites entre deux notes ; une barre suivie de `|:` ou de `[1` n'en fait qu'une. */
const BAR_LINE =
  /"[^"]*"|![^!\s|]*!|\[[A-Za-z]:[^\]]*\]|((?:::|:*\[?\|+\]?:*)(?:[ \t]*\[?\d[\d,.-]*)?)/g;
const OPENING_ONLY = /^(?:\[?\|+:|\[\|)/;

/** Enlève la mesure de la note choisie. */
export function deleteBar(score) {
  const index = getSelectedIndex(score);
  if (index < 0) return null;
  const { abc, notes } = score;
  const { first, last } = findBar(score, index);
  if (first === 0 && last === notes.length - 1) {
    return warn("C’est la seule mesure de la partition.");
  }
  const gaps = listGaps(score);
  const before = gaps.find(({ next }) => next === first);
  const after = gaps.find(({ next }) => next === last + 1);
  const remaining = notes.length - (last - first + 1);
  const selected = Math.min(first, remaining - 1);
  return {
    abc: applyEdits(abc, joinAround(gaps, before, after)),
    selection: null,
    selectNotes: [selected, selected],
    message: "Mesure supprimée.",
  };
}

/** Espaces entre les mesures : `{ start, end, next: numéro de la note qui suit, gap }`. */
function listGaps({ abc, notes }) {
  const create = (start, end, next, place) => ({
    start,
    end,
    next,
    gap: readGap(abc.slice(start, end), place),
  });
  const between = notes
    .slice(1)
    .map((note, index) => ({ note, previous: notes[index], next: index + 1 }))
    .filter(({ note, previous }) => !areInSameBar(abc, previous, note))
    .map(({ note, previous, next }) => create(previous.textEnd, note.textStart, next));
  const last = notes[notes.length - 1];
  return [
    create(getHeadEnd(abc), notes[0].textStart, 0, { isFirst: true }),
    ...between,
    create(last.textEnd, abc.length, notes.length, { isLast: true }),
  ];
}

/** Changements à faire dans le texte pour enlever ce qui est entre `before` et `after`. */
function joinAround(gaps, before, after) {
  const joined = joinGaps(before.gap, after.gap);
  let changes = [];
  if (before.gap.ending && isSectionEnd(after.gap)) {
    if (after.gap.ending) {
      joined.closes = before.gap.closes;
      changes = removeEndingBefore(gaps, before, after, joined);
    } else changes = removeLastEnding(gaps, before);
  }
  return [...changes, { ...before, end: after.end, gap: joined }].map(({ start, end, gap }) => ({
    start,
    end,
    text: writeGap(gap),
  }));
}

/** Une fin enlevée, suivie d'une autre : les suivantes sont renumérotées. */
function removeEndingBefore(gaps, before, after, joined) {
  const next = findSectionEnd(gaps, after);
  const isOnlyOneLeft = before.gap.ending.startsWith("1") && !next?.gap.ending;
  if (isOnlyOneLeft) {
    joined.ending = "";
    // La reprise finissait la 1re fin : elle finit maintenant celle qui reste.
    if (next) return [changeGap(next, { closes: next.gap.closes || after.gap.closes })];
    joined.closes = after.gap.closes;
    return [];
  }
  joined.ending = before.gap.ending;
  const changes = [];
  let previous = after;
  for (let place = next; place?.gap.ending; place = findSectionEnd(gaps, place)) {
    changes.push(changeGap(place, { ending: previous.gap.ending }));
    previous = place;
  }
  return changes;
}
/** La dernière fin enlevée : s'il ne reste que la 1re, elle perd son numéro. */
function removeLastEnding(gaps, before) {
  const start = gaps.filter(({ next, gap }) => next < before.next && isSectionEnd(gap)).pop();
  return start?.gap.ending.startsWith("1") ? [changeGap(start, { ending: "" })] : [];
}
const changeGap = (place, changes) => ({ ...place, gap: { ...place.gap, ...changes } });
const findSectionEnd = (gaps, { next }) =>
  gaps.find((place) => place.next > next && isSectionEnd(place.gap));

// Mesures vides
/** Endroits où deux barres se suivent sans note, sur la même ligne : `{ place, position }`. */
function listEmptyBars(score) {
  if (!score.notes.length) return [];
  return listGaps(score).flatMap((place) => {
    const text = score.abc.slice(place.start, place.end);
    const barLines = [...text.matchAll(BAR_LINE)].filter(([, barLine]) => barLine);
    return barLines
      .slice(1)
      .filter(([barLine], index) => {
        const { index: position, 0: previous } = barLines[index];
        const isNewLine = text
          .slice(position + previous.length)
          .split(barLine)[0]
          .includes("\n");
        return !isNewLine && !OPENING_ONLY.test(barLine);
      })
      .map(({ index }) => ({ place, position: place.start + index }));
  });
}
export const countEmptyBars = (score) => listEmptyBars(score).length;

/** Enlève les mesures sans note, de la dernière à la première. */
export function removeEmptyBars(score) {
  const emptyBars = listEmptyBars(score);
  const count = emptyBars.length;
  if (!count) return null;
  const { place, position } = emptyBars[count - 1];
  const { abc } = score;
  const { start, end, next, gap } = place;
  const before = {
    start,
    end: position,
    next,
    gap: readGap(abc.slice(start, position), { isFirst: gap.isFirst }),
  };
  const after = {
    start: position,
    end,
    next,
    gap: readGap(abc.slice(position, end), { isLast: gap.isLast }),
  };
  return {
    abc: applyEdits(abc, joinAround(listGaps(score), before, after)),
    selection: null,
    followUps: [(next) => removeOthers(next, count)],
    message: "Mesures vides enlevées.",
  };
}
function removeOthers(score, previousCount) {
  if (countEmptyBars(score) >= previousCount) return null;
  const result = removeEmptyBars(score);
  return result && { ...result, message: "" };
}
