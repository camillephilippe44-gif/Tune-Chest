/** Mots de l'appli pour le niveau, la difficulté et la notoriété d'un morceau. */

export const DIFFICULTIES = ["", "🟢 Facile", "🟠 Moyen", "🔴 Difficile"];

export const POPULARITIES = [
  "",
  "🤫 Confidentiel",
  "👥 Assez connu",
  "🌍 Incontournable",
  "🔍 Peu connu",
];
export const POPULARITY_DETAILS = [
  "",
  "presque personne ne le joue",
  "pas mal de monde le connaît",
  "tout le monde le joue",
  "connu des initiés seulement",
];
/** Du plus connu au moins connu. */
export const POPULARITY_ORDER = [3, 2, 4, 1];

export const LEVEL_SYMBOLS = { "-1": "", 1: "♪", 2: "♪♪", 3: "♪♪♪" };
export const LEVEL_NAMES = {
  0: "Pas de niveau",
  "-1": "Je ne connais pas",
  1: "Un peu",
  2: "Assez bien",
  3: "Parfaitement",
};
export const getLevelLabel = (level) =>
  `${LEVEL_SYMBOLS[level] || ""} ${LEVEL_NAMES[level]}`.trim();

export const KEY_NOTES = ["C", "C#", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const MODES = ["maj", "min", "dor", "mix", "lyd", "phr", "loc"];
