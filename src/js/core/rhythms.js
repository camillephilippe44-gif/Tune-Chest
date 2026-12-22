/** Rythmes de la musique irlandaise, dans l'ordre d'affichage de toute l'appli. */
const RHYTHM_ORDER = [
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
  "march",
  "slow air",
  "barndance",
  "strathspey",
  "highland",
  "fling",
];

/** Rang d'un rythme pour le tri : les rythmes connus, puis les autres, puis « ? » (inconnu). */
function rhythmRank(rhythm) {
  if (rhythm === "?") return 99;
  const index = RHYTHM_ORDER.indexOf(rhythm);
  return index < 0 ? 50 : index;
}

// Anciens noms, encore utilisés par les écrans pas encore réécrits.
const RO = RHYTHM_ORDER;
const rk = rhythmRank;
