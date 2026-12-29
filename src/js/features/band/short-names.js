/**
 * Nom court d'un musicien : son prénom. Deux « Marie » deviennent « Marie D. » et « Marie L. », ou
 * « Marie Du. » et « Marie Da. » si une lettre ne suffit pas. Calcul pur, testé par
 * tests/unit/short-names.test.mjs.
 */
const ACCENTS = /\p{Diacritic}/gu;
const simplify = (text) => (text || "").normalize("NFD").replace(ACCENTS, "").trim().toLowerCase();

/**
 * `person` et `people` : `{ id: pseudo ou nom écrit à la main, first: prénom, last: nom }`. Sans
 * prénom connu, `id` est rendu tel quel.
 */
export function writeShortName({ id, first, last = "" }, people) {
  if (!first) return id;
  const namesakes = people.filter(
    (other) => other.id !== id && simplify(other.first || other.id) === simplify(first),
  );
  if (!namesakes.length) return first;
  const others = namesakes.map((other) => simplify(other.last));
  // Même prénom et même nom, ou aucun des deux noms connu : seul le pseudo les distingue.
  if (others.includes(simplify(last))) return `${first} (${id})`;
  return `${first} ${shorten(last.trim(), others)}`.trim();
}

/** Le début du nom, juste assez long pour qu'aucun autre ne commence pareil. */
function shorten(last, others) {
  const letters = [...last];
  for (let count = 1; count < letters.length; count += 1) {
    const start = letters.slice(0, count).join("");
    if (!others.some((other) => other.startsWith(simplify(start)))) return `${capitalize(start)}.`;
  }
  return capitalize(last);
}

const capitalize = (text) => text.slice(0, 1).toUpperCase() + text.slice(1);
