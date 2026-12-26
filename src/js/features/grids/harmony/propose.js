/** Propositions de grilles, différentes des précédentes. */
import { copyData } from "../../../shared/lists.js";
import { AUTOMATIC_SOURCE, isFilled, listGrids } from "../model/tune-grids.js";
import { measureNovelty } from "./avoid.js";
import { harmonize } from "./harmonize.js";

const MAX_REFUSED = 4;
const MAX_TRIES = 7;
/** Part des mesures qui doivent changer. */
const MIN_NOVELTY = 0.3;
const FIRST_COST = 0.3;
const COST_GROWTH = 1.6;
const REGENERATION_COST = 0.45;

/** Propositions remplacées, par morceau : `[{ m, k, rep }]`. */
const refusedGrids = new Map();

/** Retient une proposition remplacée, pour ne pas la refaire. */
export function rememberRefusedGrid(tune, { m, k, rep }) {
  const refused = [...(refusedGrids.get(tune.id) || []), copyData({ m, k, rep })];
  refusedGrids.set(tune.id, refused.slice(-MAX_REFUSED));
}
const listKnownGrids = (tune) => [
  ...listGrids(tune).filter((grid) => grid.src === AUTOMATIC_SOURCE || isFilled(grid)),
  ...(refusedGrids.get(tune.id) || []),
];

/** Rend une grille, ou `null` si la partition est illisible : la moins semblable aux précédentes. */
export function proposeGrid(tune) {
  const grids = listKnownGrids(tune);
  let best = harmonize(tune);
  if (!best || !grids.length) return best;
  let novelty = measureNovelty(best, grids);
  let cost = FIRST_COST;
  for (let count = 0; count < MAX_TRIES && novelty < MIN_NOVELTY; count++) {
    const seed = count * 7919 + grids.length * 101 + 1;
    const other = harmonize(tune, { grids, cost, seed });
    const otherNovelty = other ? measureNovelty(other, grids) : 0;
    if (otherNovelty > novelty) {
      best = other;
      novelty = otherNovelty;
    }
    cost *= COST_GROWTH;
  }
  return best;
}

/** Autre proposition, pour remplacer quelques mesures de la grille `avoided`. */
export function proposeOtherGrid(tune, avoided) {
  const seed = Date.now() % 9973;
  return harmonize(tune, { grids: [avoided], cost: REGENERATION_COST, seed }) || harmonize(tune);
}
