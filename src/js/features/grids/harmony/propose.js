/** Propositions de grilles, différentes des précédentes. */
import { copyData } from "../../../shared/lists.js";
import { parseKey } from "../../../shared/music/keys.js";
import { listPartKeys } from "../../../shared/music/tune-keys.js";
import { AUTOMATIC_SOURCE, isFilled, listGrids } from "../model/tune-grids.js";
import { measureNovelty } from "./avoid.js";
import { anticipate, COLORS } from "./colors.js";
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

/** `colors` : voir colors.js. Rend une grille, ou `null` si la partition est illisible. */
export function proposeGrid(tune, { isRich, colors, isAnticipated }) {
  const proposal = findNewProposal(tune, isRich);
  if (!proposal) return null;
  const { grid, melody } = proposal;
  const context = { melody, tonic: getTonic(tune) };
  for (const color of colors) COLORS[color](grid.m, context);
  if (isAnticipated) anticipate(grid.m, context);
  return grid;
}
function getTonic(tune) {
  const [keyName] = listPartKeys(tune);
  const key = parseKey(keyName);
  return key && { note: key.note, name: /^\s*([A-G][#b]?)/i.exec(keyName)[1] };
}

/** Garde la proposition qui ressemble le moins aux grilles déjà connues. */
function findNewProposal(tune, isRich) {
  const grids = listKnownGrids(tune);
  let best = harmonize(tune, { isRich });
  if (!best || !grids.length) return best;
  let novelty = measureNovelty(best.grid, grids);
  let cost = FIRST_COST;
  for (let count = 0; count < MAX_TRIES && novelty < MIN_NOVELTY; count++) {
    const seed = count * 7919 + grids.length * 101 + 1;
    const isTryRich = isRich || count % 2 === 1;
    const other = harmonize(tune, { isRich: isTryRich, avoided: { grids, cost, seed } });
    const otherNovelty = other ? measureNovelty(other.grid, grids) : 0;
    if (otherNovelty > novelty) {
      best = other;
      novelty = otherNovelty;
    }
    cost *= COST_GROWTH;
  }
  return best;
}

/** Autre proposition, pour remplacer quelques mesures de la grille `avoided`. */
export function proposeOtherGrid(tune, { isRich, hasSevenths, avoided }) {
  const seed = Date.now() % 9973;
  const others = { grids: [avoided], cost: REGENERATION_COST, seed };
  const proposal =
    harmonize(tune, { isRich, hasSevenths, avoided: others }) ||
    harmonize(tune, { isRich, hasSevenths });
  return proposal && proposal.grid;
}
