/** Grille d'accords d'après la mélodie d'une partition. */
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { parseKey } from "../../../shared/music/keys.js";
import { markBars, orderBars } from "../../../shared/music/score-bars.js";
import { listPartKeys } from "../../../shared/music/tune-keys.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { BLOCK_SIZE } from "../model/blocks.js";
import { foldRepeats } from "../model/fold-repeats.js";
import { readScore } from "../score/hidden-score.js";
import { listHeardChords } from "./avoid.js";
import { listCandidates } from "./candidates.js";
import { chooseChords, countSlots } from "./choose-chords.js";
import { readMelody, readScoreKey } from "./melody.js";

const BARS_PER_LINE = 4;

/**
 * Quelques accords simples, pour démarrer : la personne construit ensuite sa propre grille.
 * `avoided` : `{ grids, cost, seed }`, grilles dont il faut s'éloigner. Rend la grille, ou `null` si
 * la partition est illisible.
 */
export const harmonize = (tune, avoided = null) =>
  readScore(removeWrittenChords(tune.abc), (visual) => harmonizeScore(visual, tune, avoided));

function harmonizeScore(visual, tune, avoided) {
  const { playedBars: order } = orderBars(visual.noteTimings || [], markBars(visual));
  if (!order.length) return null;
  const { meter, bars } = readMelody(visual);
  const playedBars = removeSecondTime(order).map((bar) => bars[bar] || []);
  const keys = readKeys(visual, tune);
  const chosen = chooseChords({
    playedBars,
    meter,
    candidates: listCandidates(keys),
    partCount: keys.length,
    avoided: avoided && {
      ...avoided,
      slots: listHeardChords(avoided.grids, {
        barCount: playedBars.length,
        slotCount: countSlots(meter),
      }),
    },
  });
  const written = chosen.map((slots) => writeBar(joinSlots(slots), slots.length));
  const { bars: m, repeats } = foldRepeats(holdSameChords(written));
  const grid = { m, k: BARS_PER_LINE };
  if (repeats.some((repeat) => repeat > 1)) grid.rep = repeats;
  return grid;
}

/** Une tonalité par partie ; celle de la partition si la première n'est pas connue. */
function readKeys(visual, tune) {
  const keys = listPartKeys(tune).map(parseKey);
  const firstKey = keys[0] || readScoreKey(visual);
  return keys.map((key) => key || firstKey);
}

/** Un morceau écrit pour être joué deux fois de suite : une fois suffit. */
function removeSecondTime(order) {
  const half = order.length / 2;
  const isPlayedTwice = order.slice(0, half).every((bar, index) => bar === order[half + index]);
  return Number.isInteger(half) && isPlayedTwice ? order.slice(0, half) : order;
}

/** Moments voisins qui ont le même accord : `[{ candidate, count }]`. */
function joinSlots(slots) {
  const joined = [];
  for (const { candidate } of slots) {
    const previous = joined[joined.length - 1];
    if (previous?.candidate === candidate) previous.count += 1;
    else joined.push({ candidate, count: 1 });
  }
  return joined;
}

function writeBar(chords, slotCount) {
  const names = chords.map(({ candidate }) => candidate.name);
  if (names.length === 1) return names;
  if (slotCount === 2) return names;
  return chords.flatMap(({ count }, index) => [names[index], ...Array(count - 1).fill(SAME_CHORD)]);
}

/** Une mesure qui garde l'accord d'avant se note « % », sauf au début d'un bloc de 8. */
const holdSameChords = (bars) =>
  bars.map((bar, index) => {
    const previous = bars[index - 1];
    const isBlockStart = index % BLOCK_SIZE === 0;
    const isSame = !isBlockStart && bar.length === 1 && previous.length === 1;
    return isSame && bar[0] === previous[0] ? [SAME_CHORD] : bar;
  });
