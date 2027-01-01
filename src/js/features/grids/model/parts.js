/**
 * Parties d'une grille (A, A′, B…), pour les écrire devant les lignes.
 *
 * Réglages de la grille : `pp` = longueur d'une partie (`off` : ne pas les montrer) ; `ps` = `split`
 * (toujours A puis A′) ou `span` (un seul A) ; `pn` = noms choisis, `{ groupe: nom }` ;
 * `pl` = hauteur des lettres (part-labels.js).
 */
import { getUsualPartLength } from "../../../core/tunes/abc-sections.js";
import { readChordTiming, SAME_CHORD } from "../../../shared/chord-timing.js";
import { last } from "../../../shared/lists.js";
import { getBarsPerLine, listBlocks, listIndexes, BLOCK_SIZE } from "./blocks.js";

const LETTERS = 26;
const SMALLEST_HALF = 4;
/** Plus court, et sans compter par 8 : ce n'est qu'un passage. */
const SHORTEST_TUNE = 14;

/**
 * Lignes de la grille avec leur partie : `[{ start, end, block, isBlockStart, isBlockEnd,
 * repeat, part, group, label }]`, ou `null` si la grille n'a pas de parties. `group` réunit les
 * lignes d'une même partie (ou d'une même moitié : A, A′).
 */
export function listParts(grid) {
  const rows = listRows(grid);
  if (grid.pp === "off" || !rows.length) return null;
  const playedCount = last(rows).playedBlockEnd;
  const partLength = findPartLength(grid, playedCount);
  if (!partLength) return null;
  const lastPart = grid.pp ? Infinity : Math.max(1, Math.round(playedCount / partLength)) - 1;

  const parts = [];
  for (const row of rows) {
    // Une ou deux mesures en trop restent avec la dernière partie.
    row.part = Math.min(lastPart, Math.floor(row.playedStart / partLength));
    (parts[row.part] ??= []).push(row);
  }
  parts.forEach((partRows, index) => {
    labelPart(partRows, { grid, index, partLength });
  });
  for (const row of rows) row.label = grid.pn?.[row.group] || row.label;
  return rows;
}

/** `playedStart` : place de la ligne dans le morceau joué, reprises comprises. */
export function listRows(grid) {
  const barsPerLine = getBarsPerLine(grid);
  const rows = [];
  let played = 0;
  for (const { index, start, end, repeat } of listBlocks(grid)) {
    const playedBlockEnd = played + (end - start) * repeat;
    for (let rowStart = start; rowStart < end; rowStart += barsPerLine) {
      rows.push({
        block: index,
        start: rowStart,
        end: Math.min(end, rowStart + barsPerLine),
        isBlockStart: rowStart === start,
        isBlockEnd: rowStart + barsPerLine >= end,
        repeat,
        playedStart: played + rowStart - start,
        playedBlockEnd,
      });
    }
    played = playedBlockEnd;
  }
  return rows;
}

function findPartLength(grid, playedCount) {
  const chosen = Number(grid.pp) || 0;
  if (chosen) return chosen;
  const isWhole = playedCount && playedCount % BLOCK_SIZE === 0;
  if (!isWhole && playedCount < SHORTEST_TUNE) return null;
  const length = getUsualPartLength(playedCount);
  return playedCount % length === BLOCK_SIZE ? BLOCK_SIZE : length;
}

function labelPart(rows, { grid, index, partLength }) {
  const letter = String.fromCharCode(65 + (index % LETTERS));
  const [first] = rows;
  const isRepeated = rows.every((row) => row.repeat > 1);
  const isOneRepeatedBlock =
    first.repeat > 1 && first.playedBlockEnd - first.playedStart >= partLength;
  if (isRepeated || isOneRepeatedBlock) {
    label(rows, letter, String(index));
    return;
  }
  const middle = index * partLength + partLength / 2;
  const halves = [
    rows.filter((row) => row.playedStart < middle),
    rows.filter((row) => row.playedStart >= middle),
  ];
  if (isSplit(halves, { grid, rows, partLength })) {
    label(halves[0], letter, `${index}a`);
    label(halves[1], `${letter}'`, `${index}b`);
  } else label(rows, letter, String(index));
}

function label(rows, text, group) {
  for (const row of rows) {
    row.label = text;
    row.group = group;
  }
}

/** Faut-il écrire la partie en deux moitiés, A et A′ ? */
function isSplit([first, second], { grid, rows, partLength }) {
  if (!first.length || !second.length) return false;
  if (grid.ps === "split") return true;
  if (grid.ps === "span" || first.length !== second.length) return false;
  const isLongUnrepeated = partLength >= 16 && rows.every((row) => row.repeat === 1);
  if (isLongUnrepeated) return true;
  return partLength / 2 >= SMALLEST_HALF && areAlike(grid, first, second);
}

/** Même début, et au moins la moitié des mesures pareilles. */
function areAlike(grid, first, second) {
  const chords = listHeardChords(grid, first);
  const others = listHeardChords(grid, second);
  if (chords.length !== others.length || !chords.some(Boolean)) return false;
  const middle = chords.length / 2;
  const isSame = chords.map((chord, index) => chord === others[index]);
  const startsAlike = isSame.every((same, index) => same || index >= middle);
  return startsAlike && isSame.filter(Boolean).length >= middle;
}

/** Accords entendus dans chaque mesure : une mesure vide prolonge celle d'avant. */
function listHeardChords(grid, rows) {
  let heard = "";
  return rows
    .flatMap(({ start, end }) => listIndexes(start, end))
    .map((barIndex) => {
      const chords = (grid.m[barIndex] || []).filter((chord) => chord !== SAME_CHORD);
      if (chords.length) heard = chords.map((chord) => readChordTiming(chord).name).join(" ");
      return heard;
    });
}
