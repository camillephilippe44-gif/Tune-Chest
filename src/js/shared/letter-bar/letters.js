/** Lettres de l'index alphabétique. */

export const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
/** Classe à part les noms qui commencent par un chiffre ou un signe. */
export const OTHER_LETTER = "#";

/** Première lettre d'un nom, en majuscule et sans accent. */
export function getFirstLetter(text) {
  const plain = String(text || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const letter = plain.charAt(0).toUpperCase();
  return LETTERS.includes(letter) ? letter : OTHER_LETTER;
}

/** Lettre présente la plus proche de celle touchée ; à égale distance, la suivante. */
export function findNearestLetter(letters, index, available) {
  for (let distance = 0; distance < letters.length; distance += 1) {
    for (const letter of [letters[index + distance], letters[index - distance]]) {
      if (available.has(letter)) return letter;
    }
  }
  return null;
}
