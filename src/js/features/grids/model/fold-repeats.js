/** Un bloc de 8 mesures joué deux fois de suite s'écrit une seule fois, avec « ×2 ». Pur. */
import { BLOCK_SIZE } from "./blocks.js";

/** `played` : mesures dans l'ordre joué. `sources` : place, dans `played`, de chaque mesure gardée. */
export function foldRepeats(played) {
  const blocks = [];
  for (let start = 0; start < played.length; start += BLOCK_SIZE) {
    const bars = played.slice(start, start + BLOCK_SIZE);
    const key = JSON.stringify(bars);
    const previous = blocks[blocks.length - 1];
    const isRepeat = previous?.key === key && bars.length === BLOCK_SIZE;
    if (isRepeat) previous.repeat += 1;
    else blocks.push({ start, bars, key, repeat: 1 });
  }
  return {
    bars: blocks.flatMap(({ bars }) => bars),
    repeats: blocks.map(({ repeat }) => repeat),
    sources: blocks.flatMap(({ start, bars }) => bars.map((_, offset) => start + offset)),
  };
}
