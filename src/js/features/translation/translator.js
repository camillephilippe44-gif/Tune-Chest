/** Traduction d'un texte français en anglais (aucun accès à l'écran). */
import { WORDINGS } from "./wordings.js";

/** En dessous de cette longueur, un texte connu n'est pas cherché à l'intérieur d'un autre. */
const MIN_PARTIAL_LENGTH = 14;
const MAX_REMEMBERED = 6000;

const FRENCH_WORDS =
  "le|la|les|des|du|de|une?|et|est|pas|pour|avec|dans|sur|ton|ta|tes|mon|ma|mes|ce|cette|qui|que" +
  "|tu|ou|au|aux|en|par|plus|sans|morceaux?|suites?";
const LOOKS_FRENCH = new RegExp(`[àâçéèêëîïôûùüœ’«»]|\\b(${FRENCH_WORDS})\\b`, "i");

/** « Groupe (3) » : le texte, et le nombre écrit après. */
const WITH_COUNT = /^(.*?)( \(\d+\))$/;
const HARD_SPACES = /[\u00a0\u202f]/g;

const applyWordings = (text) =>
  WORDINGS.reduce((result, [pattern, english]) => result.replace(pattern, english), text);

/**
 * `exact` : texte français → anglais ; `patterns` : liste de `[expression régulière, anglais]`.
 * Rend une fonction qui traduit un texte, ou le rend tel quel si elle ne le connaît pas.
 */
export function createTranslator({ exact, patterns }) {
  const remembered = new Map();
  // Les plus longs d'abord : un texte court peut faire partie d'un plus long.
  const partial = Object.keys(exact)
    .filter((text) => text.length >= MIN_PARTIAL_LENGTH)
    .sort((a, b) => b.length - a.length);

  function translatePattern(text) {
    for (const [pattern, english] of patterns) {
      const match = text.match(pattern);
      if (match)
        return english.replace(/\$(\d)/g, (_, index) => translateGroup(match[index] || ""));
    }
    return null;
  }

  /** Morceau de phrase repris dans la traduction, traduit lui aussi s'il est connu. */
  function translateGroup(group) {
    const core = group.trim();
    return exact[core] === undefined ? group : group.replace(core, exact[core]);
  }

  function translateParts(text) {
    const result = applyWordings(text);
    if (!LOOKS_FRENCH.test(result)) return result;
    return partial.reduce((current, known) => current.split(known).join(exact[known]), result);
  }

  function translateCore(text) {
    if (exact[text] !== undefined) return exact[text];
    const [, label, count] = text.match(WITH_COUNT) || [];
    if (exact[label] !== undefined) return exact[label] + count;
    const translated = translatePattern(text);
    return translated === null ? translateParts(text) : applyWordings(translated);
  }

  function translateOnce(text) {
    if (!remembered.has(text)) {
      const translated = translateCore(text);
      if (remembered.size > MAX_REMEMBERED) remembered.clear();
      remembered.set(text, translated);
    }
    return remembered.get(text);
  }

  return function translate(value) {
    const text = String(value).replace(HARD_SPACES, " ");
    const core = text.trim();
    if (!core) return value;
    const french = core.replace(/\s+/g, " ");
    const english = translateOnce(french);
    if (english === french) return value;
    const start = text.indexOf(core);
    return text.slice(0, start) + english + text.slice(start + core.length);
  };
}
