/**
 * Remet la musique à un nombre voulu de mesures par ligne, pour le plein écran et l'impression.
 * Chaque partie commence sur une nouvelle ligne ; la levée et la 2e fin ne comptent pas.
 */
import { removeLineMarks } from "./line-marks.js";
import { getHeadEnd } from "./measures.js";

const BEFORE_PART = /^(?=P:)/m;
const PART_NAME = /^P:.*\n/;
const TOKEN = new RegExp(
  [
    '"[^"]*"|![^!\\s|]*!|\\+[a-z]+\\+|\\{[^}]*\\}|\\[[A-Za-z]:[^\\]]*\\]',
    "(::|:*\\|[|\\]:]*(?:\\s*\\[?\\d[\\d,\\-]*(?![\\/\\d]))?|\\[\\|)",
  ].join("|"),
  "g",
);
const TEXTS = /"[^"]*"|![^!\s|]*!/g;
const INLINE_FIELD = /\[[A-Za-z]:[^\]]*\]/g;
const REPEAT_BAR = /:\||\|\||\|\]|::|\|:/;
/** Une première mesure plus courte que cela est une levée. */
const PICKUP_RATIO = 0.6;

const hasNotes = (music) => /[A-Ga-gzxZ]/.test(music.replace(TEXTS, "").replace(INLINE_FIELD, ""));

/** Rend `null` si l'écriture est trop particulière : paroles, voix, changements de tonalité. */
export function setBarsPerLine(abc, barsPerLine) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => /^K:/.test(line));
  if (keyLine < 0 || lines.some((line) => /^V:/.test(line))) return null;
  const music = lines.slice(keyLine + 1).filter((line) => line.trim() && !/^\s*%/.test(line));
  if (!music.length || music.some((line) => /^\s*[A-Za-z]:/.test(line))) return null;

  const bars = readBars(music.map(cleanLine).join(" "));
  if (bars.length < 2) return null;
  const rows = groupBars(bars, barsPerLine).map((row) => row.trim());
  return `${[...lines.slice(0, keyLine + 1), ...rows].join("\n")}\n`;
}

/** Pareil, mais les parties écrites (`P:`) gardent leur nom ; inchangé si c'est trop particulier. */
export function arrangeBars(abc, barsPerLine) {
  const headEnd = getHeadEnd(abc);
  const head = abc.slice(0, headEnd);
  const parts = abc.slice(headEnd).split(BEFORE_PART);
  const arranged = parts.map((part) => {
    const [name] = PART_NAME.exec(part) || [""];
    const score = setBarsPerLine(head + part.slice(name.length), barsPerLine);
    return score ? name + score.slice(headEnd) : part;
  });
  return head + arranged.join("");
}

/** Sans commentaire, ni barre oblique ou « ! » de fin de ligne. */
const cleanLine = (line) =>
  removeLineMarks(line)
    .replace(/(^|[^\\])%.*$/, "$1")
    .replace(/\\\s*$/, "")
    .trim();

/** Mesures : `[{ before: barres et textes d'avant, notes, barLine }]`. */
function readBars(music) {
  const bars = [];
  let start = 0;
  let before = "";
  for (const match of music.matchAll(TOKEN)) {
    const barLine = match[1];
    if (!barLine) continue;
    const notes = music.slice(start, match.index);
    start = match.index + match[0].length;
    if (hasNotes(notes)) {
      bars.push({ before, notes, barLine });
      before = "";
    } else if (bars.length && !before && isClosingBar(barLine) && !notes.trim()) {
      bars[bars.length - 1].barLine += ` ${barLine}`;
    } else before += notes + barLine;
  }
  const end = music.slice(start);
  if (hasNotes(end)) bars.push({ before, notes: end, barLine: "" });
  else if (end.trim() && bars.length) bars[bars.length - 1].barLine += end;
  return bars;
}
const isClosingBar = (barLine) => !/:$|\d$/.test(barLine) && !/\|:/.test(barLine);

function groupBars(bars, barsPerLine) {
  const lengths = bars.map(({ notes }) => measure(notes)).sort((a, b) => a - b);
  const usualLength = lengths[Math.floor(lengths.length / 2)] || 1;
  const rows = [];
  let row = "";
  let count = 0;
  let isPartStart = true;
  /** Nombre de mesures avant la 1re fin : la 2e fin se place au même endroit. */
  let firstEndingCount = null;

  const startRow = () => {
    if (row) rows.push(row);
    row = "";
    count = 0;
  };
  bars.forEach(({ before, notes, barLine }, index) => {
    const previousBarLine = index ? bars[index - 1].barLine : "";
    const ending = findEnding(previousBarLine + before);
    const isNewPart = /:$/.test(before.trim()) || (!ending && REPEAT_BAR.test(previousBarLine));
    if (count > 0 && isNewPart) {
      startRow();
      isPartStart = true;
      firstEndingCount = null;
    }
    if (ending === 1) firstEndingCount = count;
    else if (ending > 1 && firstEndingCount != null) count = firstEndingCount;
    else if (count >= barsPerLine) startRow();
    row += `${before}${notes}${barLine} `;
    const isPickup = isPartStart && measure(notes) < usualLength * PICKUP_RATIO;
    if (!isPickup) count++;
    isPartStart = false;
  });
  startRow();
  return rows;
}

/** Numéro de la fin (1, 2…) écrit après une barre, ou 0. */
const findEnding = (barLine) => Number(/(\d)[\d,-]*$/.exec(barLine.trim())?.[1] || 0);

/** Durée des notes, en unités de la partition ; un accord compte pour sa première note. */
function measure(notes) {
  const firstNotes = notes
    .replace(/"[^"]*"|![^!\s|]*!|\{[^}]*\}/g, "")
    .replace(/\[([^\]:]*)\]/g, (_, chord) => /[\^_=]*[A-Ga-g][,']*[\d/]*/.exec(chord)?.[0] || "");
  let length = 0;
  for (const match of firstNotes.matchAll(/[A-Ga-gzx][,']*(\d*)(\/*)(\d*)/g)) {
    const [, numerator, slashes, denominator] = match;
    const divisor = slashes ? Number(denominator) || 2 ** slashes.length : 1;
    length += (Number(numerator) || 1) / divisor;
  }
  return length;
}
