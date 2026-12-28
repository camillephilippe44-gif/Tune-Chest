/** Rythmes de la musique irlandaise, dans l'ordre d'affichage de toute l'appli. */
export const RHYTHM_ORDER = [
  "reel",
  "single reel",
  "jig",
  "single jig",
  "hop jig",
  "slip jig",
  "slide",
  "hornpipe",
  "polka",
  "waltz",
  "mazurka",
  "polska",
  "march",
  "slow air",
  "barndance",
  "strathspey",
  "highland",
  "fling",
];

const UNLISTED_RANK = 50;
const UNKNOWN_RANK = 99;

/** Rang d'un rythme pour le tri : les rythmes connus, puis les autres, puis « ? » (inconnu). */
export function rankRhythm(rhythm) {
  if (rhythm === "?") return UNKNOWN_RANK;
  const index = RHYTHM_ORDER.indexOf(rhythm);
  return index < 0 ? UNLISTED_RANK : index;
}
