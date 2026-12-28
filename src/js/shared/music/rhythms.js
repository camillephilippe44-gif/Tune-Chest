/** Rythmes : couleur, chiffrage et partition vierge. L'ordre d'affichage est dans js/core/rhythms.js. */

/** Couleur de chaque rythme, en marge des cartes. */
const RHYTHM_COLORS = {
  reel: "#1e6fe0",
  "single reel": "#5d9cf5",
  jig: "#2e9e5b",
  "single jig": "#62c08a",
  "hop jig": "#b08ae6",
  "slip jig": "#8e5bd6",
  hornpipe: "#e08a1e",
  polka: "#d6457a",
  slide: "#1fa7a7",
  waltz: "#c9a227",
  barndance: "#7a8b3a",
  strathspey: "#a0522d",
  highland: "#c0392b",
  fling: "#6c5ce7",
  "slow air": "#5b7083",
  march: "#a8456b",
  mazurka: "#4f7f5f",
  polska: "#3f6f9f",
  medley: "#b5503c",
};
const OTHER_RHYTHM_COLOR = "#8e8e93";
export const getRhythmColor = (rhythm) => RHYTHM_COLORS[rhythm] || OTHER_RHYTHM_COLOR;

/** Chiffrage de chaque rythme, dans l'ordre proposé pour une partition vierge : `[6, 8]`. */
const RHYTHM_METERS = {
  reel: [4, 4],
  jig: [6, 8],
  "slip jig": [9, 8],
  hornpipe: [4, 4],
  polka: [2, 4],
  slide: [12, 8],
  waltz: [3, 4],
  march: [4, 4],
  "slow air": [3, 4],
  barndance: [4, 4],
  mazurka: [3, 4],
  polska: [3, 4],
  "single reel": [4, 4],
  "single jig": [6, 8],
  "hop jig": [9, 8],
  strathspey: [4, 4],
  highland: [4, 4],
  fling: [4, 4],
};

/** En-têtes d'une partition vierge. */
export function createBlankAbc(title, rhythm, key) {
  const meter = RHYTHM_METERS[rhythm] || RHYTHM_METERS.reel;
  return [
    "X:1",
    `T:${title || "Nouveau morceau"}`,
    `R:${rhythm}`,
    `M:${meter.join("/")}`,
    "L:1/8",
    `K:${key.replace(/\s+/g, "")}`,
    "",
  ].join("\n");
}

export const listMeteredRhythms = () => Object.keys(RHYTHM_METERS);
/** `[6, 8]` pour une jig ; rien pour un rythme inconnu. */
export const findMeter = (rhythm) => RHYTHM_METERS[rhythm];
