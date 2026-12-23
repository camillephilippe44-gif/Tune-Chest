/** Types d'accords : leurs notes, et leur simplicité. */

/** Titres des groupes de types, dans l'ordre d'affichage. */
export const CHORD_TYPE_GROUPS = [
  "Accords de base",
  "Septièmes",
  "Sixtes et ajouts",
  "Neuvièmes, onzièmes, treizièmes",
  "Altérés",
];

/**
 * `[nom, intervalles depuis la fondamentale, intervalles qu'on peut omettre, libellé, groupe, rareté]`.
 * La rareté sert à choisir le nom le plus naturel d'une position : plus petite, plus courante.
 */
const TYPES = [
  ["", [0, 4, 7], [7], "M (majeur)", 0, 0],
  ["m", [0, 3, 7], [7], "m (mineur)", 0, 0.2],
  ["5", [0, 7], [], "5 (quinte)", 0, 1.5],
  ["dim", [0, 3, 6], [], "dim (diminué)", 0, 2.2],
  ["aug", [0, 4, 8], [], "aug (augmenté)", 0, 2.6],
  ["sus4", [0, 5, 7], [], "sus4", 0, 1.6],
  ["sus2", [0, 2, 7], [], "sus2", 0, 1.8],
  ["sus2sus4", [0, 2, 5, 7], [7], "sus2sus4", 0, 3.5],
  ["7", [0, 4, 7, 10], [7], "7", 1, 1],
  ["maj7", [0, 4, 7, 11], [7], "maj7", 1, 1.4],
  ["m7", [0, 3, 7, 10], [7], "m7", 1, 1.1],
  ["m(maj7)", [0, 3, 7, 11], [7], "m(maj7)", 1, 3.6],
  ["m7b5", [0, 3, 6, 10], [], "m7♭5 (demi-dim.)", 1, 2.6],
  ["dim7", [0, 3, 6, 9], [], "dim7", 1, 2.7],
  ["7sus4", [0, 5, 7, 10], [7], "7sus4", 1, 2.4],
  ["7sus2", [0, 2, 7, 10], [7], "7sus2", 1, 3.4],
  ["maj7sus2", [0, 2, 7, 11], [7], "maj7sus2", 1, 3.9],
  ["6", [0, 4, 7, 9], [7], "6", 2, 2],
  ["m6", [0, 3, 7, 9], [7], "m6", 2, 2.2],
  ["add9", [0, 2, 4, 7], [7], "add9", 2, 2.1],
  ["madd9", [0, 2, 3, 7], [7], "m(add9)", 2, 2.3],
  ["add11", [0, 4, 5, 7], [7], "add11", 2, 3.3],
  ["madd11", [0, 3, 5, 7], [7], "m(add11)", 2, 3.4],
  ["6/9", [0, 2, 4, 7, 9], [7], "6/9", 2, 3.4],
  ["m6/9", [0, 2, 3, 7, 9], [7], "m6/9", 2, 3.8],
  ["9", [0, 2, 4, 7, 10], [7], "9", 3, 3],
  ["maj9", [0, 2, 4, 7, 11], [7], "maj9", 3, 3.2],
  ["m9", [0, 2, 3, 7, 10], [7], "m9", 3, 3.1],
  ["9sus4", [0, 2, 5, 7, 10], [7], "9sus4", 3, 3.6],
  ["11", [0, 2, 4, 5, 7, 10], [2, 4, 7], "11", 3, 4.5],
  ["m11", [0, 2, 3, 5, 7, 10], [2, 7], "m11", 3, 4.2],
  ["13", [0, 2, 4, 7, 9, 10], [2, 7], "13", 3, 4],
  ["maj13", [0, 2, 4, 7, 9, 11], [2, 7], "maj13", 3, 4.4],
  ["m13", [0, 2, 3, 7, 9, 10], [2, 7], "m13", 3, 4.4],
  ["7b5", [0, 4, 6, 10], [], "7♭5", 4, 4.4],
  ["7#5", [0, 4, 8, 10], [], "7♯5", 4, 4.4],
  ["7b9", [0, 1, 4, 7, 10], [7], "7♭9", 4, 4.2],
  ["7#9", [0, 3, 4, 7, 10], [7], "7♯9", 4, 4.2],
  ["9#11", [0, 2, 4, 6, 7, 10], [7], "9♯11", 4, 5],
  ["maj7b5", [0, 4, 6, 11], [], "maj7♭5", 4, 4.8],
  ["maj7#5", [0, 4, 8, 11], [], "maj7♯5", 4, 4.8],
  ["maj7#11", [0, 4, 6, 7, 11], [], "maj7♯11", 4, 4.6],
];

export const CHORD_TYPES = TYPES.map(([id, intervals, optional, label, group, complexity]) => ({
  id,
  intervals,
  optional,
  label,
  group,
  complexity,
}));

const TYPES_BY_ID = new Map(CHORD_TYPES.map((type) => [type.id, type]));
export const findChordType = (id) => TYPES_BY_ID.get(id);
