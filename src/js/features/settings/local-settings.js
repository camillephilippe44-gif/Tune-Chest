/** Réglages gardés sur l'appareil sous forme de texte simple (sans JSON). */

export function readText(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function writeText(key, text) {
  try {
    localStorage.setItem(key, text);
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
