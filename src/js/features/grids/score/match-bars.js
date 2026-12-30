/** Quelle mesure de la grille va avec chaque mesure de la partition. Calcul pur. */
import { listBlocks, listPlayedBars } from "../model/blocks.js";

const MAX_BLOCKS = 10;

/**
 * `playedBars` : numéro de la mesure écrite, à chaque rang joué. Rend une fonction : numéro d'une
 * mesure de la partition → numéro d'une mesure de la grille.
 */
export function matchBars(grid, playedBars) {
  const gridBars = listPlayedBars(grid);
  const match = findMatch(grid, gridBars, playedBars);
  if (match.isWritten) return (bar) => match.gridBars[bar] ?? bar;
  const stretch = match.isPlayed ? 1 : getStretch(gridBars.length, playedBars.length);
  return (bar) => {
    const order = playedBars.indexOf(bar);
    if (order < 0) return bar;
    if (match.isPlayed) return match.gridBars[order];
    return (stretch > 1 && gridBars[stretchOrder(order, playedBars.length, stretch)]) || bar;
  };
}

/** Mesure de la grille à chaque rang joué ; `null` si la grille ne suit pas l'ordre joué. */
export function matchPlayedBars(grid, playedBars) {
  const { gridBars, isPlayed } = findMatch(grid, listPlayedBars(grid), playedBars);
  return isPlayed ? gridBars : null;
}

/**
 * La grille suit l'ordre joué (`isPlayed`) ou l'ordre écrit (`isWritten`). Si les longueurs ne vont
 * pas, on cherche si d'autres reprises les accorderaient.
 */
function findMatch(grid, gridBars, playedBars) {
  const playedCount = playedBars.length;
  const writtenCount = playedCount ? Math.max(...playedBars) + 1 : 0;
  const hasRepeats = writtenCount > 0 && writtenCount < playedCount;
  if (gridBars.length === playedCount) return { gridBars, isPlayed: true };
  if (hasRepeats && gridBars.length === writtenCount) return { gridBars, isWritten: true };
  const played = fitRepeats(grid, playedCount);
  if (played) return { gridBars: played, isPlayed: true };
  const written = hasRepeats && fitRepeats(grid, writtenCount);
  return written ? { gridBars: written, isWritten: true } : {};
}

/** Change le moins de reprises possible pour jouer `count` mesures. Rend `null` si c'est impossible. */
function fitRepeats(grid, count) {
  const blocks = listBlocks(grid);
  if (!blocks.length || blocks.length > MAX_BLOCKS) return null;
  let best = null;
  for (let choice = 0; choice < 2 ** blocks.length; choice++) {
    const isChanged = (index) => Boolean((choice >> index) & 1);
    const repeats = blocks.map(({ repeat }, index) =>
      isChanged(index) ? (repeat > 1 ? 1 : 2) : repeat,
    );
    const changes = blocks.filter((_, index) => isChanged(index)).length;
    const bars = listPlayedBars({ m: grid.m, rep: repeats });
    if (bars.length === count && (!best || changes < best.changes)) best = { bars, changes };
  }
  return best && best.bars;
}

/** Grille deux fois plus longue que le morceau, par exemple : reprises toutes écrites. */
const getStretch = (gridCount, playedCount) =>
  playedCount && gridCount % playedCount === 0 ? gridCount / playedCount : 1;
function stretchOrder(order, playedCount, stretch) {
  const partLength = playedCount % 8 === 0 ? 8 : 4;
  return Math.floor(order / partLength) * partLength * stretch + (order % partLength);
}
