/** Partition sans notes, aux mesures d'une grille : on l'écrira plus tard. Aucun accès à l'écran. */
import { BLOCK_SIZE, listBlocks } from "../model/blocks.js";

const BARS_PER_LINE = 4;
const FIRST_PART = /\nP:A\n?$/;

/** `header` : en-têtes ABC ; `eighths` : nombre de croches d'une mesure. */
export function writeBlankScore(header, grid, eighths) {
  const parts = listBlocks(grid).map(({ index, start, end, repeat }) => {
    const isRepeated = repeat > 1;
    const letter = String.fromCharCode(65 + index);
    const bars = Array.from({ length: end - start }, (_, bar) => {
      const isLast = bar === end - start - 1;
      const barLine = isLast ? (isRepeated ? ":|" : "|]") : "|";
      const isLineEnd = bar === BARS_PER_LINE - 1 && end - start > BARS_PER_LINE;
      return ` z${eighths} ${barLine}${isLineEnd ? "\n" : ""}`;
    });
    return `P:${letter}\n${isRepeated ? "|:" : "|"}${bars.join("")}`;
  });
  return `${header.replace(FIRST_PART, "\n")}${parts.join("\n")}\n`;
}

/** Grille vide de `partCount` parties de 8 mesures. */
export function createGridOfParts(partCount, isRepeated, meter) {
  return {
    m: Array.from({ length: partCount * BLOCK_SIZE }, () => []),
    k: BARS_PER_LINE,
    rep: Array(partCount).fill(isRepeated ? 2 : 1),
    ts: meter,
  };
}
