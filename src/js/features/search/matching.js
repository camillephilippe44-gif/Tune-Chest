/** Comparaison de textes : sans accents, sans majuscules, apostrophes ignorées. Logique pure. */

const SNIPPET_LENGTH = 70;

export function simplify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ");
}

/** `query` doit déjà être simplifiée. */
export const matches = (text, query) => simplify(text).includes(query);

export const anyMatches = (texts, query) => texts.some((text) => matches(text, query));

/** Première ligne qui contient la recherche, sans les accords entre crochets. */
export function findSnippet(text, query) {
  const line = String(text || "")
    .split("\n")
    .find((candidate) => matches(candidate, query));
  if (!line) return "";
  return line
    .replace(/\[[^\]]*\]/g, "")
    .trim()
    .slice(0, SNIPPET_LENGTH);
}

/** Assemble les détails non vides : « reel · D ». */
export const joinDetails = (...details) => details.filter(Boolean).join(" · ");
