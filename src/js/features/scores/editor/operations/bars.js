/** Barres de mesure, reprises, 1re et 2e fins, parties, tonalité et chiffrage. */
import { findBar, getSelectedIndex, replaceText, warn } from "../abc/score.js";

const BAR_LINE = /::|:*\[?\|+\]?:*/;
const NUMBERED_BAR_LINE = /(::|:*\[?\|+\]?:*)(\d*)/;
const TEXTS = /"[^"]*"/g;
const KEY_FIELD = /^K:.*$/m;
const PART_FIELD = /^P:.*$/gm;
const FIRST_LETTER = "A".charCodeAt(0);
const LAST_LETTER_INDEX = 25;

/** Place une barre après la note choisie, ou remplace celle qui y est. `barLine` : `|`, `:|`… */
export function putBarLine(score, barLine) {
  const { abc, notes, selection } = score;
  if (!selection) return null;
  const next = notes[getSelectedIndex(score) + 1];
  const start = selection.end;
  const end = next ? next.start : abc.length;
  return {
    abc: replaceText(abc, start, end, writeBarLine(abc, start, end, barLine, Boolean(next))),
    selection,
    message: `Barre « ${barLine} » placée après la note.`,
  };
}
function writeBarLine(abc, start, end, barLine, isBeforeNote) {
  const space = abc.slice(start, end);
  const current = BAR_LINE.exec(space.replace(TEXTS, (text) => "_".repeat(text.length)));
  if (current && isBeforeNote) {
    return replaceText(space, current.index, current.index + current[0].length, barLine);
  }
  const isSpaced = /^\s/.test(space) || /\s$/.test(abc.slice(0, start));
  return `${isSpaced ? "" : " "}${barLine} ${space.replace(/^[ \t]+/, "")}`;
}

/** 1re ou 2e fin à partir de la note choisie ; la même touche la retire. */
export function toggleEnding(score, number) {
  const { abc, notes, selection } = score;
  if (!selection) return null;
  const previous = notes[getSelectedIndex(score) - 1];
  const start = previous ? previous.end : 0;
  const space = abc.slice(start, selection.start);
  const name = number === 1 ? "1re" : "2e";
  let changed = `${space.trimEnd()} |${number} `;
  let message = `${name} fin à partir de cette note.`;
  const current = NUMBERED_BAR_LINE.exec(space);
  if (current && previous) {
    const [text, barLine, currentNumber] = current;
    const isMarked = currentNumber === String(number);
    if (isMarked) message = `Fin ${number} retirée.`;
    const numbered = barLine + (isMarked ? "" : number);
    changed = replaceText(space, current.index, current.index + text.length, numbered);
  }
  return {
    abc: replaceText(abc, start, selection.start, changed),
    selection: shiftSelection(selection, changed.length - space.length),
    message,
  };
}
const shiftSelection = (selection, distance) =>
  selection && { ...selection, start: selection.start + distance, end: selection.end + distance };

/** `field` : `K` (tonalité) ou `M` (chiffrage). */
export function setField({ abc, selection }, field, value) {
  const line = `${field}:${value}`;
  const current = new RegExp(`^${field}:.*$`, "m");
  const changed = current.test(abc) ? abc.replace(current, () => line) : addField(abc, field, line);
  return {
    abc: changed,
    selection: shiftSelection(selection, changed.length - abc.length),
    message: `${field === "K" ? "Tonalité" : "Mesure"} : ${value}.`,
  };
}
/** La tonalité est toujours le dernier champ de l'en-tête. */
function addField(abc, field, line) {
  const key = KEY_FIELD.exec(abc);
  if (key && field !== "K") return replaceText(abc, key.index, key.index, `${line}\n`);
  return abc.replace(/^(X:.*\n)?/, (number) => `${number}${line}\n`);
}

/** Pose un repère A, B, C… au début de la mesure, ou retire celui qui y est. */
export function togglePart(score) {
  const index = getSelectedIndex(score);
  if (index < 0) {
    return warn("Touche d’abord une note de la mesure où commence la partie.");
  }
  const { abc, notes } = score;
  const headEnd = getHeadEnd(abc);
  const { position, isLineStart } = findPartStart(abc, headEnd, notes[findBar(score, index).first]);
  const lineStart = abc.lastIndexOf("\n", position - 2) + 1;
  const previousLine = abc.slice(lineStart, position);
  if (isLineStart && previousLine.startsWith("P:") && lineStart >= headEnd) {
    return {
      abc: numberParts(replaceText(abc, lineStart, position, "")).abc,
      selection: null,
      message: "Repère de partie retiré.",
    };
  }
  const { abc: numbered, count } = numberParts(insertPart(abc, position, isLineStart));
  const letter = getPartLetter(count - 1);
  return {
    abc: numbered,
    selection: null,
    message:
      `Partie ${letter} : repère ajouté au début de la mesure (touche à nouveau pour ` +
      `l’enlever). Les lettres se suivent dans l’ordre.`,
  };
}
const getPartLetter = (index) =>
  String.fromCharCode(FIRST_LETTER + Math.min(LAST_LETTER_INDEX, index));

/** Position qui suit l'en-tête. */
export function getHeadEnd(abc) {
  const key = KEY_FIELD.exec(abc);
  return key ? key.index + key[0].length + 1 : 0;
}

/** Début de la partie : avant une barre de reprise ouvrante, ou au début de la ligne. */
function findPartStart(abc, headEnd, { start }) {
  let barStart = start;
  while (barStart > headEnd && /[ \t|:\][12.]/.test(abc[barStart - 1])) barStart--;
  const barLines = abc.slice(barStart, start);
  const repeatIndex = barLines.search(/\|:|::|\[\|/);
  const isAfterBreak = abc[barStart - 1] === "\n" || barStart <= headEnd;
  let position = start;
  if (repeatIndex >= 0) position = barStart + repeatIndex;
  else if (isAfterBreak) position = barStart;

  const lineStart = abc.lastIndexOf("\n", position - 1) + 1;
  const isLineStart = !/[^|:\][ \t]/.test(abc.slice(lineStart, position));
  return { position: isLineStart ? lineStart : position, isLineStart };
}

function insertPart(abc, position, isLineStart) {
  if (isLineStart) return replaceText(abc, position, position, "P:?\n");
  const before = abc.slice(0, position).replace(/[ \t]+$/, "");
  return `${before}\nP:?\n${abc.slice(position).replace(/^[ \t]+/, "")}`;
}

/** Remet les lettres des parties dans l'ordre. */
function numberParts(abc) {
  const headEnd = Math.max(0, getHeadEnd(abc) - 1);
  let count = 0;
  const music = abc.slice(headEnd).replace(PART_FIELD, () => `P:${getPartLetter(count++)}`);
  return { abc: abc.slice(0, headEnd) + music, count };
}
