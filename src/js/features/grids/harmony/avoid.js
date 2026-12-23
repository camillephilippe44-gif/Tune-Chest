/** Pour ne pas refaire une proposition déjà vue. Calcul pur. */
import { SAME_CHORD, stripChordTiming } from "../../../shared/chord-timing.js";
import { listPlayedBars } from "../model/blocks.js";

/** Accords déjà entendus à chaque moment : une liste d'ensembles, `slotCount` par mesure. */
export function listHeardChords(grids, { barCount, slotCount }) {
  const heard = [];
  for (const grid of grids) {
    const bars = listPlayedBars(grid);
    if (bars.length === barCount)
      addGrid(
        heard,
        bars.map((bar) => grid.m[bar] || []),
        slotCount,
      );
  }
  return heard;
}
function addGrid(heard, bars, slotCount) {
  let current = "";
  bars.forEach((chords, bar) => {
    for (let slot = 0; slot < slotCount; slot++) {
      const chord = chords[Math.floor((slot * chords.length) / slotCount)];
      if (chord && chord !== SAME_CHORD) current = stripChordTiming(chord);
      if (current) (heard[bar * slotCount + slot] ??= new Set()).add(current);
    }
  });
}

const listBarTexts = (grid) => listPlayedBars(grid).map((bar) => JSON.stringify(grid.m[bar]));

/** Part des mesures qui changent par rapport à la plus proche des autres grilles, de 0 à 1. */
export function measureNovelty(grid, others) {
  const bars = listBarTexts(grid);
  const shares = others.map((other) => {
    const otherBars = listBarTexts(other);
    if (otherBars.length !== bars.length) return 1;
    return bars.filter((bar, index) => bar !== otherBars[index]).length / bars.length;
  });
  return Math.min(...shares);
}
