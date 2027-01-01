/**
 * Habitudes d'écriture de chaque rythme : les découpages d'une mesure selon son nombre de notes, du
 * plus courant au moins courant, en croches. Ceux des reels viennent des cent reels d'O'Neill
 * (`src/recueils/`) ; les autres, de l'usage. Aucun accès à l'écran.
 */
const IN_FOUR = [
  ["8"],
  ["4 4", "6 2", "2 6"],
  ["2 2 4", "4 2 2", "3 1 4", "2 4 2"],
  ["2 2 2 2", "3 1 2 2", "2 2 3 1", "2 3 1 2", "4 2 1 1", "1 1 2 4", "2 1 1 4"],
  ["2 1 1 2 2", "3 1 2 1 1", "2 2 2 1 1", "1 1 2 2 2", "2 2 1 1 2", "1 1 1 1 4"],
  ["2 1 1 2 1 1", "1 1 1 1 2 2", "2 1 1 1 1 2", "3 1 1 1 1 1", "1 1 1 1 3 1", "2 2 1 1 1 1"],
  ["1 1 1 1 2 1 1", "2 1 1 1 1 1 1", "1 1 1 1 1 1 2", "1 1 2 1 1 1 1"],
];
/** Dernière mesure d'une partie. */
const FOUR_ENDINGS = { 3: ["2 2 4"], 5: ["1 1 1 1 4"], 6: ["1 1 1 1 2 2"], 7: ["1 1 1 1 1 1 2"] };
const HORNPIPE_ENDINGS = { ...FOUR_ENDINGS, 5: ["1 1 2 2 2", "1 1 1 1 4"] };

const JIG = [
  ["6"],
  ["3 3", "5 1"],
  ["3 2 1", "2 1 3"],
  ["2 1 2 1", "1 1 1 3", "3 1 1 1"],
  ["2 1 1 1 1", "1 1 1 2 1"],
];
const JIG_ENDINGS = { 2: ["3 3"], 3: ["2 1 3"], 4: ["1 1 1 3"], 5: ["1 1 1 2 1"] };

const SLIP_JIG = [
  [],
  ["6 3", "3 6"],
  ["3 3 3"],
  ["3 3 2 1", "3 2 1 3", "2 1 3 3"],
  ["2 1 2 1 3", "3 2 1 2 1", "1 1 1 3 3"],
  ["2 1 2 1 2 1", "3 2 1 1 1 1", "3 1 1 1 2 1"],
  ["2 1 1 1 1 2 1", "2 1 2 1 1 1 1", "1 1 1 2 1 2 1", "3 1 1 1 1 1 1"],
  ["2 1 1 1 1 1 1 1", "1 1 1 2 1 1 1 1", "1 1 1 1 1 1 2 1"],
];
const SLIP_JIG_ENDINGS = { 4: ["2 1 3 3"], 5: ["2 1 2 1 3"], 7: ["1 1 1 1 1 1 3"] };

const SLIDE = [
  ["12"],
  ["6 6"],
  ["3 3 6"],
  ["3 3 3 3"],
  ["2 1 3 3 3", "2 1 2 1 6"],
  ["2 1 2 1 3 3", "2 1 3 2 1 3"],
  ["2 1 2 1 2 1 3", "2 1 1 1 1 3 3"],
  ["2 1 2 1 2 1 2 1", "2 1 1 1 1 2 1 3"],
  ["2 1 1 1 1 2 1 2 1", "2 1 2 1 2 1 1 1 1"],
  ["2 1 1 1 1 2 1 1 1 1", "1 1 1 1 1 1 2 1 2 1"],
  ["2 1 1 1 1 1 1 1 1 1 1", "1 1 1 1 1 1 2 1 1 1 1"],
];
const SLIDE_ENDINGS = { 7: ["2 1 2 1 2 1 3"], 8: ["2 1 1 1 1 2 1 3"] };

const POLKA = [
  ["4"],
  ["2 2", "3 1"],
  ["2 1 1", "1 1 2"],
  ["1 1 1 1", "1.5 .5 1 1", "1.5 .5 1.5 .5"],
  ["1 .5 .5 1 1", "1 1 1 .5 .5", "1.5 .5 1 .5 .5"],
  ["1 .5 .5 1 .5 .5", ".5 .5 .5 .5 1 1", "1 1 .5 .5 .5 .5"],
  [".5 .5 .5 .5 1 .5 .5", "1 .5 .5 .5 .5 .5 .5"],
];
const POLKA_ENDINGS = { 3: ["1 1 2"] };

const WALTZ = [
  ["6"],
  ["4 2", "2 4"],
  ["2 2 2", "3 1 2", "4 1 1"],
  ["2 2 1 1", "2 1 1 2", "1 1 2 2", "3 1 1 1"],
  ["2 1 1 1 1", "1 1 1 1 2", "1 1 2 1 1"],
];
const MAZURKA = [
  ...WALTZ.slice(0, 3),
  ["1 1 2 2", "1.5 .5 2 2", "2 2 1 1"],
  ["1 1 1 1 2", "1 1 2 1 1", "2 1 1 1 1"],
];

const reel = { inside: IN_FOUR, endings: FOUR_ENDINGS };
const jig = { inside: JIG, endings: JIG_ENDINGS };
const slipJig = { inside: SLIP_JIG, endings: SLIP_JIG_ENDINGS };
const slide = { inside: SLIDE, endings: SLIDE_ENDINGS };
const polka = { inside: POLKA, endings: POLKA_ENDINGS };
const waltz = { inside: WALTZ, endings: {} };
const mazurka = { inside: MAZURKA, endings: {} };
const HABITS = {
  hornpipe: { inside: IN_FOUR, endings: HORNPIPE_ENDINGS },
  mazurka,
  polska: mazurka,
};
/** Rythme inconnu, ou écrit dans une autre mesure : d'après la durée de la mesure, en croches. */
const BY_LENGTH = { 4: polka, 8: reel, 9: slipJig, 12: slide };

const sum = (lengths) => lengths.reduce((total, length) => total + length, 0);

/**
 * Découpages habituels d'une mesure de `total` croches en `count` notes : `[[2, 1, 1, 2, 2]]`.
 * `isEnding` : dernière mesure d'une partie.
 */
export function listHabits(rhythm, { count, total, isCompound, isEnding }) {
  const usual = BY_LENGTH[total] || (isCompound ? jig : waltz);
  const { inside, endings } = HABITS[rhythm] || usual;
  const patterns = [...((isEnding && endings[count]) || []), ...(inside[count - 1] || [])];
  return patterns
    .map((pattern) => pattern.split(" ").map(Number))
    .filter((lengths) => lengths.length === count && sum(lengths) === total);
}
