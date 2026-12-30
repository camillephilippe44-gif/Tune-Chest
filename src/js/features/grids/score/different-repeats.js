/**
 * Reprises de la partition où la grille n'a pas les mêmes accords la deuxième fois : sur la partition,
 * les mesures n'y sont écrites qu'une fois, il faut les dérouler pour y mettre tous les accords.
 */
import { findMeasureAt, readMeasures } from "../../../shared/abc/measures.js";
import { canUnroll, listRepeats, unrollGroups } from "../../../shared/abc/unroll-repeats.js";
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { matchPlayedBars } from "./match-bars.js";
import { readScoreBars } from "./write-chords.js";

/**
 * Mesures de la partition jouées avec des accords différents. Pur. `selected` : mesures de la grille
 * à écrire, ou `null` pour toutes.
 */
export function listDifferentBars(grid, playedBars, selected = null) {
  const gridBars = matchPlayedBars(grid, playedBars);
  if (!gridBars) return [];
  const heard = listHeard(gridBars.map((gridBar) => grid.m[gridBar] || []));
  const passes = new Map();
  playedBars.forEach((bar, order) => {
    passes.set(bar, [...(passes.get(bar) || []), order]);
  });
  return [...passes]
    .filter(([, orders]) => new Set(orders.map((order) => heard[order])).size > 1)
    .filter(([, orders]) => !selected || orders.some((order) => selected.has(gridBars[order])))
    .map(([bar]) => bar);
}

/** Accords entendus dans chaque mesure ; une mesure vide, ou « % », prolonge l'accord d'avant. */
function listHeard(bars) {
  let current = "";
  return bars.map((bar) => {
    const chords = bar.map((chord) => {
      if (chord && chord !== SAME_CHORD) current = chord;
      return current;
    });
    return new Set(chords).size > 1 ? chords.join(" ") : current;
  });
}

/**
 * `null` si tout tient sur la partition. Sinon `{ abc }` : la partition avec ces reprises déroulées, ou
 * `null` si on ne sait pas les dérouler.
 */
export function unrollDifferentRepeats(abc, grid, selected) {
  const score = readScoreBars(abc);
  const different = score ? listDifferentBars(grid, score.playedBars, selected) : [];
  if (!different.length) return null;
  if (!canUnroll(abc)) return { abc: null };
  const measures = readMeasures(abc);
  const places = different
    .filter((bar) => score.bars[bar]?.length)
    .map((bar) => findMeasureAt(measures, score.bars[bar][0].position));
  const repeats = listRepeats(abc, measures).filter(({ first, last }) =>
    places.some((place) => first <= place && place <= last),
  );
  return { abc: repeats.length ? unrollGroups(abc, repeats) : null };
}
