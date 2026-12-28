/** Structure d'un morceau d'après sa partition : nombre de mesures, et blocs de 8 joués deux fois. */
import { BLOCK_SIZE, countBlocks, listBlocks, setRepeats } from "./blocks.js";

const IGNORED = /"[^"]*"|![^!\s|]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]/g;
/** Fin d'une partie : reprise, double barre ou barre finale ; pas la barre d'une 1re fois. */
const PART_END = /:\|+(?!\s*\[?[12])|\|\||\|\]/g;
const REPEAT_START = /^\s*(\|\|?:|::|\|:)/;
const ENDING_MARKS = /(\||\[)\s*[12]/g;
const FIRST_ENDING = /(?:\||\[)\s*1(?=\s|[A-Ga-g~(^_=])/;
const SECOND_ENDING = /(?:\||\[)\s*2(?=\s|[A-Ga-g~(^_=])/;
const PICKUP_SHARE = 0.65;
const DEFAULT_BAR_COUNT = 16;

const hasNotes = (text) => /[A-Ga-gz]/.test(text);
const countBars = (text) => text.split(/\||\[\|/).filter((bar) => /[A-Ga-gzZx]/.test(bar)).length;
const getTextLength = (bar) => bar.replace(/[\s:]/g, "").length;

/** Rend `{ barCount, repeats }` (`repeats` : `null` sans reprise), ou `null` si c'est illisible. */
export function readStructure(abc) {
  const music = readMusic(abc);
  if (!music) return null;
  const parts = splitParts(music);
  if (!parts.length) return null;
  removePickups(parts);

  const structure = { barCount: 0, repeats: [] };
  for (const part of parts) addPart(structure, part);
  const { barCount, repeats } = structure;
  if (!barCount) return null;
  const allRepeats = Array.from({ length: countBlocks(barCount) }, (_, i) => repeats[i] || 1);
  return { barCount, repeats: allRepeats.some((repeat) => repeat > 1) ? allRepeats : null };
}

/** Notes de la partition, sans en-têtes, accords, ornements ni commentaires. */
function readMusic(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  if (keyLine < 0) return "";
  return lines
    .slice(keyLine + 1)
    .map((line) => line.replace(/%.*$/, ""))
    .filter((line) => !/^[A-Za-z]:/.test(line))
    .join(" ")
    .replace(IGNORED, " ")
    .replace(/\s+/g, " ");
}

function splitParts(music) {
  const parts = [];
  let start = 0;
  for (const match of music.matchAll(PART_END)) {
    parts.push({ text: music.slice(start, match.index), end: match[0] });
    start = match.index + match[0].length;
  }
  const rest = music.slice(start);
  if (hasNotes(rest.replace(ENDING_MARKS, ""))) parts.push({ text: rest, end: "" });
  return parts.filter(({ text }) => hasNotes(text));
}

/** Une première mesure bien plus courte que les autres est une levée : elle ne compte pas. */
function removePickups(parts) {
  const lengths = parts
    .flatMap(({ text }) => text.split("|").map(getTextLength))
    .filter((length) => length > 1)
    .sort((a, b) => a - b);
  const usualLength = lengths[lengths.length >> 1] || 8;
  for (const part of parts) {
    part.startsWithRepeat = REPEAT_START.test(part.text);
    const bars = part.text.split("|");
    const first = bars.findIndex(hasNotes);
    const isLongEnough = bars.filter(hasNotes).length > 2;
    if (first < 0 || !isLongEnough) continue;
    if (getTextLength(bars[first]) >= PICKUP_SHARE * usualLength) continue;
    bars[first] = "";
    part.text = bars.join("|");
  }
}

function addPart(structure, { text, end, startsWithRepeat }) {
  const firstEnding = text.search(FIRST_ENDING);
  const secondEnding = text.search(SECOND_ENDING);
  const timesPlayed = end.startsWith(":") || secondEnding >= 0 || startsWithRepeat ? 2 : 1;
  if (firstEnding < 0) {
    addBars(structure, countBars(text), timesPlayed);
    return;
  }
  const hasSecond = secondEnding > firstEnding;
  const common = countBars(text.slice(0, firstEnding));
  const first = countBars(text.slice(firstEnding, hasSecond ? secondEnding : text.length));
  const second = hasSecond ? countBars(text.slice(secondEnding)) : first;
  addBars(structure, timesPlayed * common + first + second, 1);
}

/** Des blocs entiers de 8 mesures se notent « ×2 » ; le reste est écrit en entier. */
function addBars(structure, barCount, timesPlayed) {
  const { barCount: start } = structure;
  const isWholeBlocks = barCount % BLOCK_SIZE === 0 && start % BLOCK_SIZE === 0;
  if (timesPlayed < 2 || !isWholeBlocks) {
    structure.barCount += timesPlayed * barCount;
    return;
  }
  structure.barCount += barCount;
  for (let block = start / BLOCK_SIZE; block < structure.barCount / BLOCK_SIZE; block++) {
    structure.repeats[block] = timesPlayed;
  }
}

/** Nombre de mesures entendues, reprises comprises. */
export function countPlayedBars(barCount, repeats) {
  const blocks = listBlocks({ m: Array(barCount), rep: repeats || [] });
  return blocks.reduce((sum, { start, end, repeat }) => sum + (end - start) * repeat, 0);
}

/** Donne à la grille la structure du morceau, en gardant ses accords dans l'ordre où ils sont joués. */
export function applyStructure(grid, { barCount, repeats }) {
  const heard = listBlocks(grid).flatMap(({ start, end, repeat }) =>
    Array(repeat).fill(grid.m.slice(start, end)).flat(),
  );
  const bars = [];
  let played = 0;
  for (const { start, end, repeat } of listBlocks({ m: Array(barCount), rep: repeats || [] })) {
    for (let offset = 0; offset < end - start; offset++) {
      bars.push([...(heard[played + offset] || [])]);
    }
    played += (end - start) * repeat;
  }
  grid.m = bars;
  setRepeats(grid, repeats);
}

export const createEmptyBars = (count) => Array.from({ length: count }, () => []);
/** Grille vierge, aux mesures du morceau. */
export function createBlankGrid(tune) {
  const structure = readStructure(tune.abc);
  const grid = { m: createEmptyBars(structure?.barCount || tune.bars || DEFAULT_BAR_COUNT), k: 4 };
  setRepeats(grid, structure?.repeats);
  return grid;
}

/** Vrai si la grille joue autant de mesures que le morceau. */
export const fitsStructure = (grid, { barCount, repeats }) =>
  countPlayedBars(grid.m.length, grid.rep) === countPlayedBars(barCount, repeats);
