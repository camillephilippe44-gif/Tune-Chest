/**
 * Écrit en entier une partie qui a une 1re et une 2e fin : les mesures 1 à 7, la 1re fin,
 * les mesures 1 à 7 à nouveau, puis la 2e fin, soit 16 mesures au lieu de 9.
 */
import { last } from "../../../../shared/lists.js";
import {
  closesRepeat,
  completes,
  findMeasureAt,
  isPickup,
  opensRepeat,
  readBarLength,
  readMeasures,
} from "../../../../shared/abc/measures.js";
import { readParts, writeParts } from "../../../../shared/abc/parts.js";
import { replaceText, warn } from "../abc/score.js";

const STRONG_BAR = /\|\||\|\]/;

/** Développe la partie de la note choisie ; sinon, toutes celles qui ont deux fins. */
export function developEndings(score) {
  const { abc, selection } = score;
  const groups = findGroups(abc);
  if (!groups.length) {
    return warn("Aucune partie n’a une 1re et une 2e fin à écrire en entier.");
  }
  const { measures } = readParts(abc);
  const chosen = selection ? findMeasureAt(measures, selection.start) : -1;
  const selected = groups.filter((group) => group.first <= chosen && chosen <= group.last);
  const developed = selected.length ? selected : groups;
  const changed = [...developed].reverse().reduce(developGroup, abc);
  const barCount = readMeasures(changed).length - measures.length;
  const s = developed.length > 1 ? "s" : "";
  return {
    abc: changed,
    selection: null,
    message:
      `${developed.length} partie${s} écrite${s} en entier : ${barCount} mesures ajoutées. ` +
      "Tu peux modifier la deuxième fois sans toucher à la première.",
  };
}

/** `[{ first, firstEnding, secondEnding, last }]`, numéros de mesures. */
function findGroups(abc) {
  const { parts, measures } = readParts(abc);
  const groups = [];
  measures.forEach(({ ending }, firstEnding) => {
    if (ending !== "1") return;
    const secondEnding = measures.findIndex(
      (measure, index) => index > firstEnding && measure.ending,
    );
    if (secondEnding < 0 || measures[secondEnding].ending !== "2") return;
    const first = findBodyStart(measures, parts, firstEnding);
    if (first === firstEnding) return;
    groups.push({ first, firstEnding, secondEnding, last: findEnd(measures, parts, secondEnding) });
  });
  return groups;
}

/** La reprise revient au dernier « |: », sinon au début de la partie. */
function findBodyStart(measures, parts, firstEnding) {
  const part = last(parts.filter((candidate) => candidate.first <= firstEnding));
  for (let index = firstEnding; index > part.first; index--) {
    if (opensRepeat(measures[index].opening)) return index;
  }
  return part.first;
}

/** La 2e fin s'arrête à une barre de fin ou de reprise, ou avec la partie. */
function findEnd(measures, parts, secondEnding) {
  const nextPart = parts.find(({ first }) => first > secondEnding);
  const limit = (nextPart?.first ?? measures.length) - 1;
  for (let index = secondEnding; index < limit; index++) {
    const { closing } = measures[index];
    if (closesRepeat(closing) || opensRepeat(closing) || STRONG_BAR.test(closing.text)) {
      return index;
    }
  }
  return limit;
}

function developGroup(abc, group) {
  const { parts, measures, isWritten } = readParts(abc);
  const changed = writeInFull(abc, measures, group);
  if (!isWritten) return changed;

  const { first, firstEnding, secondEnding } = group;
  const added = readMeasures(changed).length - measures.length;
  const moved = parts.map((part) =>
    part.first > first ? { ...part, first: part.first + added } : part,
  );
  const model = last(parts.filter((part) => part.first <= first));
  const second = {
    first: secondEnding,
    name: `${model.name.replace(/'+$/, "")}'`,
  };
  const isFree = firstEnding > first && !moved.some((part) => part.first === second.first);
  return writeParts(changed, isFree ? [...moved, second] : moved);
}

function writeInFull(abc, measures, { first, firstEnding, secondEnding, last: end }) {
  const getText = (from, to) =>
    abc.slice(measures[from].contentStart, measures[to].contentEnd).trim();
  const barLength = readBarLength(abc);
  const pickup = measures[first];
  const hasPickup = isPickup(measures, first, barLength) && firstEnding - first > 1;
  const isJoined = hasPickup && completes(measures[secondEnding - 1], pickup, barLength);
  const secondStart = hasPickup && !isJoined ? first + 1 : first;

  const start = getText(first, firstEnding - 1);
  const firstEnd = getText(firstEnding, secondEnding - 1);
  const again = getText(secondStart, firstEnding - 1);
  const secondEnd = getText(secondEnding, end);
  const music =
    `${start} | ${firstEnd} ${isJoined ? "" : "|\n"}${again} | ${secondEnd} ` +
    writeClosing(measures[end]);

  const { opening, contentStart } = pickup;
  const isWithBar = opensRepeat(opening);
  const from = isWithBar ? opening.index : contentStart;
  const before = isWithBar ? writeOpening(abc, opening) : "";
  return replaceText(abc, from, measures[end].end, before + music);
}

/** Barre qui reste à la place de « |: ». */
function writeOpening(abc, opening) {
  if (closesRepeat(opening)) return ":| ";
  const isAlone = /(^|[|\]:\n])[ \t]*$/.test(abc.slice(0, opening.index));
  return isAlone ? "" : "|| ";
}
function writeClosing({ closing }) {
  if (!closing) return "|]";
  if (opensRepeat(closing)) return "|| |:";
  return closesRepeat(closing) ? "||" : closing.text;
}
