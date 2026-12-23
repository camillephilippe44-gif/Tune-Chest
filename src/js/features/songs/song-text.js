/**
 * Texte d'une chanson. Aucun accès à l'écran.
 *
 * « ## Refrain » ou « [Refrain] » est un titre de partie. Les accords sont écrits dans le texte,
 * devant leur mot : « [Am]Quand je [G]pars », ou sur une ligne à part, au-dessus des paroles.
 */
const NOTE = "[A-G][#b♯♭]?";
const QUALITY = "(?:maj|min|dim|aug|sus|add|m|M|°|ø|\\+)?\\d{0,2}(?:sus\\d|add\\d|b\\d|#\\d)*";
const CHORD = new RegExp(`^${NOTE}${QUALITY}(?:/${NOTE})?$`);
/** Écrits avec les accords : silence, mesure répétée, barre de mesure, nombre de fois… */
const CHORD_LINE_SIGN = /^(?:N\.?C\.?|%|\||x\d+|\(?x\d+\)?|\/)$/;
const PART_TITLE = /^\s*(?:##\s*(.+)|\[([^\]]{2,})\]\s*)$/;
export const CHORD_IN_TEXT = /\[([^[\]]+)\]/g;
const TRACE_TEXT_LENGTH = 60;

export const normalizeText = (text) =>
  String(text || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200b\ufeff]/g, "");

export const isChord = (text) => CHORD.test(text) || CHORD_LINE_SIGN.test(text);
export const hasChordInText = (line) => /\[[^[\]]+\]/.test(line);

/** Vrai si la ligne ne contient que des accords. */
export function isChordLine(line) {
  const words = line.trim().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((word) => isChord(word.replace(/[()]/g, "") || "|"));
}

/** Titre de la partie écrite sur cette ligne, ou un texte vide. */
export function getPartTitle(line) {
  const [, hashTitle, bracketTitle] = PART_TITLE.exec(line) || [];
  if (bracketTitle && isChord(bracketTitle.trim())) return "";
  return (hashTitle || bracketTitle || "").trim();
}

/** Nombre d'accords écrits entre crochets. */
export const countChords = (text) =>
  text
    .split("\n")
    .filter((line) => !getPartTitle(line))
    .reduce((count, line) => count + (line.match(CHORD_IN_TEXT)?.length || 0), 0);

export function hasChords(song) {
  if (!song?.ltx) return false;
  const text = normalizeText(song.ltx);
  return countChords(text) > 0 || text.split("\n").some((line) => line.trim() && isChordLine(line));
}

export const removeChords = (line) => line.replace(CHORD_IN_TEXT, "");

/** Texte court qui reconnaît une ligne, même si elle change de place : les traits y sont attachés. */
export const getLineMark = (line) =>
  removeChords(line).replace(/\s+/g, " ").trim().slice(0, TRACE_TEXT_LENGTH);

/** Mots de la ligne, avec leurs accords : `{ text, start }`. */
export const listWords = (line) =>
  [...line.matchAll(/(?:\[[^[\]]+\]|\S)+/g)].map((match) => ({
    text: match[0],
    start: match.index,
  }));
