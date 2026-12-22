/** Recherche dans l'aide : mots utiles, classement, surlignage. Logique pure. */

const COMMON_WORDS = new Set(
  (
    "the a an to how do i my is of in on for with can it what does " +
    "de des du la le les un une et en a au aux je j me mon ma mes on ce ca que qui quoi " +
    "comment faire fait est pour par sur avec dans il elle se sa son ses l d qu y ne pas " +
    "t tu te ton ta tes"
  ).split(" "),
);
const TITLE_POINTS = 5;
const KEYWORD_POINTS = 3;
const BODY_POINTS = 1;
/** À partir de ce nombre de mots, une réponse peut en manquer un. */
const LONG_QUESTION = 3;

/** Sans accents ni majuscules. Garde la longueur du texte, sauf « œ » qui devient « oe ». */
export const simplify = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/œ/g, "oe");

/** Mots de la question, sans les mots courants (« comment », « le »…) s'il en reste d'autres. */
export function extractWords(question) {
  const words = simplify(question)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);
  const useful = words.filter((word) => !COMMON_WORDS.has(word));
  return useful.length ? useful : words;
}

const toSearchable = (text) => ` ${simplify(text).replace(/[^a-z0-9]+/g, " ")} `;

/** Note d'un article pour des mots ; 0 s'il ne répond pas à la question. */
export function scoreArticle(article, words) {
  const title = toSearchable(article.title);
  const keywords = toSearchable(article.keywords);
  const body = toSearchable(article.body.replace(/<[^>]+>/g, " "));
  let score = 0;
  let missing = 0;
  for (const word of words) {
    const start = ` ${word}`;
    if (title.includes(start)) score += TITLE_POINTS;
    else if (keywords.includes(start)) score += KEYWORD_POINTS;
    else if (body.includes(start)) score += BODY_POINTS;
    else missing += 1;
  }
  const allowedMissing = words.length >= LONG_QUESTION ? 1 : 0;
  return missing > allowedMissing ? 0 : score;
}

/** Articles qui répondent, le meilleur d'abord. */
export function rankArticles(articles, words) {
  return articles
    .map((article) => ({ article, score: scoreArticle(article, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ article }) => article);
}

/** Découpe un titre pour surligner les mots trouvés : `[{ text, isMatch }]`. */
export function splitMatches(title, words) {
  const parts = [];
  let position = 0;
  const add = (end, isMatch) => {
    if (end > position) parts.push({ text: title.slice(position, end), isMatch });
    position = Math.max(position, end);
  };
  for (const { start, end } of findMatches(simplify(title), words)) {
    if (start < position) continue;
    add(start, false);
    add(end, true);
  }
  add(title.length, false);
  return parts;
}

/** Endroits où un mot du titre commence par un des mots cherchés. */
function findMatches(text, words) {
  const matches = [];
  for (const word of words) {
    let start = text.indexOf(word);
    while (start >= 0) {
      const isWordStart = !start || !/[a-z0-9]/.test(text[start - 1]);
      if (isWordStart) matches.push({ start, end: start + word.length });
      start = text.indexOf(word, start + 1);
    }
  }
  return matches.sort((a, b) => a.start - b.start);
}
