/** Grille d'accords d'après la mélodie d'une partition. */
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { parseKey, toNote } from "../../../shared/music/keys.js";
import { markBars, orderBars } from "../../../shared/music/score-bars.js";
import { listPartKeys } from "../../../shared/music/tune-keys.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { BLOCK_SIZE } from "../model/blocks.js";
import { foldRepeats } from "../model/fold-repeats.js";
import { readScore } from "../score/hidden-score.js";
import { listHeardChords } from "./avoid.js";
import { listCandidates, listScaleNotes } from "./candidates.js";
import { chooseChords, countSlots } from "./choose-chords.js";
import { readMelody, readScoreKey } from "./melody.js";

const BARS_PER_LINE = 4;
const AUDIBLE_WEIGHT = 0.06;

/**
 * `avoided` : `{ grids, cost, seed }`, grilles dont il faut s'éloigner. Rend `{ grid, melody }`, ou
 * `null` si la partition est illisible. `melody` : `{ bars, barLength, beat, scale }`, où
 * `bars[mesure de la grille]` donne ses notes (melody.js).
 */
export const harmonize = (tune, options) =>
  readScore(removeWrittenChords(tune.abc), (visual) => harmonizeScore(visual, tune, options));

function harmonizeScore(visual, tune, { isRich, hasSevenths = false, avoided = null }) {
  const { playedBars: order } = orderBars(visual.noteTimings || [], markBars(visual));
  if (!order.length) return null;
  const { meter, beat, bars } = readMelody(visual);
  const playedBars = removeSecondTime(order).map((bar) => bars[bar] || []);
  const keys = readKeys(visual, tune);
  const chosen = chooseChords({
    playedBars,
    meter,
    candidates: listCandidates(keys),
    partCount: keys.length,
    isRich,
    avoided: avoided && {
      ...avoided,
      slots: listHeardChords(avoided.grids, {
        barCount: playedBars.length,
        slotCount: countSlots(meter),
      }),
    },
  });
  const written = chosen.map((slots, bar) => {
    const part = Math.floor((bar * keys.length) / chosen.length);
    const scale = hasSevenths && listScaleNotes(keys[part]);
    return writeBar(joinSlots(slots), slots.length, scale);
  });
  const { bars: m, repeats, sources } = foldRepeats(holdSameChords(written));
  const grid = { m, k: BARS_PER_LINE };
  if (repeats.some((repeat) => repeat > 1)) grid.rep = repeats;
  const melody = {
    bars: sources.map((bar) => playedBars[bar]),
    barLength: meter.length,
    beat,
    scale: listScaleNotes(keys[0]),
  };
  return { grid, melody };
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

/** Moments voisins qui ont le même accord : `[{ candidate, notes, count }]`. */
function joinSlots(slots) {
  const joined = [];
  for (const { candidate, notes } of slots) {
    const previous = joined[joined.length - 1];
    if (previous?.candidate === candidate) {
      previous.notes = [...previous.notes, ...notes];
      previous.count += 1;
    } else joined.push({ candidate, notes, count: 1 });
  }
  return joined;
}

/** `scale` : notes de la gamme, pour ajouter des septièmes ; sinon `false`. */
function writeBar(chords, slotCount, scale) {
  const names = chords.map(({ candidate, notes }) =>
    scale ? addSeventh(candidate, notes, scale) : candidate.name,
  );
  if (names.length === 1) return names;
  if (slotCount === 2) return names;
  return chords.flatMap(({ count }, index) => [names[index], ...Array(count - 1).fill(SAME_CHORD)]);
}
function addSeventh({ root, type, name }, notes, scale) {
  const majorSeventh = toNote(root + 11);
  const isMajorSeventh = type !== "m" && scale.includes(majorSeventh);
  const seventh = isMajorSeventh ? majorSeventh : toNote(root + 10);
  if (!scale.includes(seventh)) return name;
  const isHeard = notes.some(({ note }) => note === seventh);
  const isClashing = notes.some(
    ({ note, weight }) =>
      weight > AUDIBLE_WEIGHT && [1, 11].some((gap) => note === toNote(seventh + gap)),
  );
  if (isClashing && !isHeard) return name;
  return name + (isMajorSeventh ? "maj7" : "7");
}

/** Une mesure qui garde l'accord d'avant se note « % », sauf au début d'un bloc de 8. */
const holdSameChords = (bars) =>
  bars.map((bar, index) => {
    const previous = bars[index - 1];
    const isBlockStart = index % BLOCK_SIZE === 0;
    const isSame = !isBlockStart && bar.length === 1 && previous.length === 1;
    return isSame && bar[0] === previous[0] ? [SAME_CHORD] : bar;
  });
