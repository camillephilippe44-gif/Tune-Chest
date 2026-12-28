/** Titres des morceaux : nettoyage, comparaison et recherche. */

const RHYTHM_IN_BRACKETS = new RegExp(
  "\\s*[([]\\s*(?:(?:single|double|slip|set|barn|highland|flat|slow)\\s*)?" +
    "(?:reel|jig|hornpipe|polka|slide|waltz|valse|mazurka|barndance|dance|strathspey|march|air|" +
    "fling|schottische|scottish|three-two|3\\/2|polska|an\\s*dro|gavotte|bourr[ée]e|" +
    "hanter\\s*dro|planxty)s?\\s*[)\\]]\\s*$",
  "i",
);
const TRAILING_ARTICLE = /^(.*?),\s*(The|An|A)$/i;
const LEADING_ARTICLE = /^(The|An|A)\s+(?=\S)/i;
const ACCENTS = /[\u0300-\u036f]/g;
/** Mots trop courants pour servir à une recherche. */
const COMMON_WORDS = new Set(
  "the a an of le la les de du des and et to in on na".split(" "), // anglais, français, gaélique
);

const removeAccents = (text) => text.toLowerCase().normalize("NFD").replace(ACCENTS, "");

/** « The Kesh (jig) » et « Kesh, The » → « Kesh ». */
export const cleanTitle = (title) =>
  String(title ?? "")
    .trim()
    .replace(RHYTHM_IN_BRACKETS, "")
    .replace(TRAILING_ARTICLE, "$1")
    .replace(LEADING_ARTICLE, "")
    .trim();

/** Titres séparés par « / », « · », « → » ou un tiret entouré d'espaces. */
const ARTICLE_IN_NAME = /(^|[/·→]\s*|\s[-–]\s+)(?:The|An|A)\s+(?=[^\s/·→–-])/gi;
const ARTICLE_AFTER_TITLE = /,\s*(?:The|An|A)(?=\s*(?:$|[/·→]|\s[-–]\s))/gi;

/** Nom d'une suite, sans les articles : « The Kesh / A Fig » → « Kesh / Fig ». */
export const cleanSetName = (name) =>
  String(name ?? "")
    .replace(ARTICLE_AFTER_TITLE, "")
    .replace(ARTICLE_IN_NAME, "$1")
    .trim();

/** Titre réduit à ses lettres et chiffres, pour comparer deux écritures du même titre. */
export const normalizeTitle = (title) =>
  removeAccents(cleanTitle(title))
    .replace(/^(the|a|an|le|la|les)\s+/, "")
    .replace(/[^a-z0-9]/g, "");

/** Clé d'un morceau : la même pour toutes les versions d'un même titre. */
export const getTuneKey = (tune) => normalizeTitle(tune.ot || tune.title);

export const splitWords = (text) =>
  removeAccents(String(text || ""))
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !COMMON_WORDS.has(word));

/** Vrai si le titre contient la recherche, ou tous ses mots dans n'importe quel ordre. */
export function matchesQuery(title, query) {
  const normalized = normalizeTitle(title);
  const wanted = normalizeTitle(query);
  if (wanted && normalized.includes(wanted)) return true;
  const words = splitWords(query);
  return words.length > 0 && words.every((word) => normalized.includes(word));
}
