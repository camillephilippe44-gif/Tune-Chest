/** Mesures des rythmes, et place habituelle des notes longues dans les partitions. */

const COMMON_TIME = { length: 8, meter: "4/4", group: 4, beat: 2, taps: [4, 2] };
const WALTZ_TIME = { length: 6, meter: "3/4", group: 2, beat: 2, taps: [2, 6] };
/**
 * En croches : mesure, notes reliées par une barre, temps, et ce qu'on bat du pied quand on tape le
 * tempo (un reel se bat à la blanche ou à la noire).
 */
const METERS = {
  reel: COMMON_TIME,
  "single reel": COMMON_TIME,
  hornpipe: COMMON_TIME,
  march: COMMON_TIME,
  barndance: COMMON_TIME,
  strathspey: COMMON_TIME,
  jig: { length: 6, meter: "6/8", group: 3, beat: 3, taps: [3] },
  "slip jig": { length: 9, meter: "9/8", group: 3, beat: 3, taps: [3] },
  slide: { length: 12, meter: "12/8", group: 3, beat: 3, taps: [3] },
  polka: { length: 4, meter: "2/4", group: 2, beat: 2, taps: [2, 4] },
  waltz: WALTZ_TIME,
  mazurka: WALTZ_TIME,
  polska: WALTZ_TIME,
  "slow air": WALTZ_TIME,
};
export const getMeter = (rhythm) => METERS[rhythm] || COMMON_TIME;

/** Coût d'une note de 1, 2, 3… croches : rare = cher. */
const LENGTH_COSTS = [0, 0.1, 1.7, 2.2, 3.2, 5, 4, 6, 4.5];
/** Une note longue commence sur un temps ; elle ne déborde presque jamais de la mesure. */
const OFF_BEAT_COST = 3.5;
const DOTTED_OFF_BEAT_COST = 1.8;
const ACROSS_BAR_COST = 4.5;

/** Coût d'une note de `length` croches écrite à `position` dans la mesure. */
export function getPlacementCost({ length: barLength, beat }, position, length) {
  let cost = LENGTH_COSTS[length] ?? 7;
  if (length > 1 && position % beat) {
    // « A B3 » dans un reel : la note longue finit avec le demi-temps.
    const endsOnGroup = beat === 2 && length === 3 && position % 4 === 1;
    cost += endsOnGroup ? DOTTED_OFF_BEAT_COST : OFF_BEAT_COST;
  }
  if (position + length > barLength) cost += ACROSS_BAR_COST;
  return cost;
}
