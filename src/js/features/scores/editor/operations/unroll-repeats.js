/**
 * « Dérouler les reprises » : écrit deux fois ce qui se joue deux fois. Une partie de 8 mesures
 * avec une barre de reprise, ou avec une 1re et une 2e fin, devient 16 mesures écrites.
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
import { guessParts, readBraces, UNNAMED, writeBraces } from "../../../../shared/abc/parts.js";
import { replaceText, warn } from "../abc/score.js";

const STRONG_BAR = /\|\||\|\]/;
/** Plusieurs voix, ou des paroles sous les notes : elles ne suivraient pas la musique. */
const LINKED_LINES = /^[Vw]:/m;

/** Déroule les reprises touchées par la sélection ; sans sélection, toutes. */
export function unrollRepeats(score) {
  const { abc } = score;
  if (LINKED_LINES.test(abc)) {
    return warn("Pas possible avec plusieurs voix ou des paroles sous les notes.");
  }
  const { groups, chosen } = chooseGroups(score);
  if (!groups.length) return warn("Aucune reprise à dérouler dans ce morceau.");
  if (!chosen.length) {
    return warn("Pas de reprise à cet endroit. Pour tout le morceau, désélectionne les notes.");
  }
  const changed = [...chosen].reverse().reduce(unrollGroup, abc);
  const barCount = readMeasures(changed).length - readMeasures(abc).length;
  const s = chosen.length > 1 ? "s" : "";
  return {
    abc: changed,
    selection: null,
    message:
      `${chosen.length} reprise${s} déroulée${s} : ${barCount} mesures ajoutées. ` +
      "Tu peux modifier la deuxième fois sans toucher à la première.",
  };
}

/** Ce que le bouton va dérouler, écrit sous son nom. */
export function describeUnrolling(score) {
  const { groups, chosen } = chooseGroups(score);
  if (!groups.length) return "aucune reprise dans ce morceau";
  if (!score.selection) return "tout le morceau";
  if (!chosen.length) return "pas de reprise à cet endroit";
  if (chosen.length === 1) return "la reprise choisie";
  return `les ${chosen.length} reprises choisies`;
}

function chooseGroups({ abc, selection }) {
  const measures = readMeasures(abc);
  const groups = findGroups(guessParts(abc, measures), measures);
  if (!selection) return { groups, chosen: groups };
  const from = findMeasureAt(measures, selection.start);
  const to = findMeasureAt(measures, Math.max(selection.start, selection.end - 1));
  const chosen = groups.filter((group) => group.first <= to && from <= group.last);
  return { groups, chosen };
}

/**
 * `[{ first, bodyEnd, passEnd, secondEnding, last }]`, numéros de mesures. `first` à `bodyEnd` :
 * joué deux fois ; `passEnd` : fin de la première fois ; `secondEnding` : 2e fin, ou `null`.
 */
function findGroups(parts, measures) {
  const groups = [];
  measures.forEach(({ ending, closing }, index) => {
    const group =
      ending === "1"
        ? findEndings(parts, measures, index)
        : closesRepeat(closing) && findSimpleRepeat(parts, measures, index);
    if (group) groups.push(group);
  });
  return groups;
}

function findEndings(parts, measures, firstEnding) {
  const secondEnding = measures.findIndex(({ ending }, index) => index > firstEnding && ending);
  if (secondEnding < 0 || measures[secondEnding].ending !== "2") return null;
  const first = findBodyStart(parts, measures, firstEnding);
  if (first === firstEnding) return null;
  return {
    first,
    bodyEnd: firstEnding - 1,
    passEnd: secondEnding - 1,
    secondEnding,
    last: findEnd(measures, parts, secondEnding),
  };
}

function findSimpleRepeat(parts, measures, end) {
  const first = findBodyStart(parts, measures, end);
  if (measures.slice(first, end + 1).some(({ ending }) => ending)) return null;
  return { first, bodyEnd: end, passEnd: end, secondEnding: null, last: end };
}

/** On revient au dernier « |: » ; sinon à la reprise d'avant, ou au début de la partie. */
function findBodyStart(parts, measures, end) {
  let first = end;
  while (first > 0 && !opensRepeat(measures[first].opening)) {
    if (closesRepeat(measures[first - 1].closing)) break;
    first -= 1;
  }
  if (opensRepeat(measures[first].opening)) return first;
  const part = last(parts.filter((candidate) => candidate.first <= end));
  return Math.max(first, part.first);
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

function unrollGroup(abc, group) {
  const { braces, measures } = readBraces(abc);
  const pickup = readPickup(abc, measures, group);
  const changed = writeTwice(abc, measures, group, pickup);
  if (!braces.length) return changed;
  const added = readMeasures(changed).length - measures.length;
  const bodyStart = group.first + (pickup.exists ? 1 : 0);
  return writeBraces(
    changed,
    braces.flatMap((brace) => repeatBrace(brace, group, { added, bodyStart })),
  );
}

/** Une accolade de la reprise revient la deuxième fois : « A » puis « A' ». */
function repeatBrace(brace, group, { added, bodyStart }) {
  const { first, bodyEnd, passEnd, last: end } = group;
  if (brace.last < first) return [brace];
  if (brace.first > passEnd) {
    return [{ ...brace, first: brace.first + added, last: brace.last + added }];
  }
  // Elle déborde de la reprise : elle s'allonge.
  if (brace.first < first || brace.last > end) return [{ ...brace, last: brace.last + added }];
  const once = { ...brace, last: Math.min(brace.last, passEnd) };
  if (brace.first > bodyEnd) return [once];
  const toSecondTime = (index) => passEnd + 1 + Math.max(index, bodyStart) - bodyStart;
  const again = {
    name: brace.name === UNNAMED ? UNNAMED : `${brace.name.replace(/'+$/, "")}'`,
    first: toSecondTime(brace.first),
    last: brace.last >= passEnd ? end + added : toSecondTime(Math.min(brace.last, bodyEnd)),
  };
  return [once, again];
}

/** Levée du début ; `isJoined` : elle complète la dernière mesure de la première fois. */
function readPickup(abc, measures, { first, bodyEnd, passEnd }) {
  const barLength = readBarLength(abc);
  const exists = isPickup(measures, first, barLength) && bodyEnd > first;
  return { exists, isJoined: exists && completes(measures[passEnd], measures[first], barLength) };
}

function writeTwice(abc, measures, group, pickup) {
  const { first, bodyEnd, passEnd, secondEnding, last: end } = group;
  const getText = (from, to) =>
    abc.slice(measures[from].contentStart, measures[to].contentEnd).trim();
  const hasEndings = secondEnding !== null;
  const firstEnd = hasEndings ? ` | ${getText(bodyEnd + 1, passEnd)}` : "";
  const secondEnd = hasEndings ? ` | ${getText(secondEnding, end)}` : "";
  const joined = pickup.isJoined ? ` ${getText(first, first)}` : "";
  const again = getText(pickup.exists ? first + 1 : first, bodyEnd);
  const music =
    `${getText(first, bodyEnd)}${firstEnd}${joined} |\n${again}${secondEnd} ` +
    writeClosing(measures[end], end === measures.length - 1);

  const { opening, contentStart } = measures[first];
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
function writeClosing({ closing }, isLast) {
  if (!closing) return "|]";
  if (opensRepeat(closing)) return "|| |:";
  if (!closesRepeat(closing)) return closing.text;
  return isLast ? "|]" : "||";
}
