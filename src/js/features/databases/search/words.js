/** Comparaison des titres, avec les règles de tout le reste de l'appli. */
import { splitWords } from "../../../bridges/search.js";
import { normalizeTitle } from "../../../bridges/common.js";

export { normalizeTitle, splitWords };

/** Vrai si tous les mots cherchés sont dans ce titre simplifié. */
export const matchesAllWords = (name, words) =>
  words.length > 0 && words.every((word) => name.includes(word));
