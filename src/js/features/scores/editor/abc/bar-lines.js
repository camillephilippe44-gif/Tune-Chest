/**
 * Ce qui sépare deux mesures dans le texte ABC : barre, reprises, numéro de fin, retour à la ligne,
 * champs (`P:B`). `readGap` le lit, `joinGaps` réunit ce qui entourait une mesure enlevée, `writeGap`
 * le récrit. Aucun accès à l'écran.
 */
const FIELD_LINE = /^\s*(?:[A-Za-z]:|%)/;
const PART_LINE = /^\s*P:/;
/** Textes et ornements posés sur la barre ; changements de tonalité ou de chiffrage. */
const SIGNS = /"[^"]*"|![^!\s|]*!/g;
const INLINE_FIELDS = /\[[A-Za-z]:[^\]]*\]/g;
const ENDING = /\[?(\d[\d,.-]*)/;

/**
 * `closes`, `opens` : fin et début de reprise ; `ending` : numéro de fin (« 1 », « 2 ») ; `strong` :
 * `||`, `|]` ou rien ; `isFirst`, `isLast` : avant la première note, après la dernière.
 */
export function readGap(text, { isFirst = false, isLast = false } = {}) {
  const lines = text.split("\n");
  const isField = (line, index) => (index > 0 || isFirst) && FIELD_LINE.test(line);
  const fields = lines.filter(isField);
  const music = lines.filter((line, index) => !isField(line, index)).join("\n");
  const bars = music.replace(SIGNS, "").replace(INLINE_FIELDS, "");
  const compact = bars.replace(/\s/g, "");
  return {
    isFirst,
    isLast,
    closes: /:\||::/.test(compact),
    opens: /\|:|::/.test(compact),
    ending: ENDING.exec(bars)?.[1] || "",
    strong: /\|\]/.exec(bars)?.[0] || /\|\|/.exec(bars)?.[0] || "",
    signs: music.match(SIGNS) || [],
    inlineFields: music.match(INLINE_FIELDS) || [],
    fields,
    hasBreak: text.includes("\n"),
    isSpaced: /^\s/.test(text),
  };
}

const hasPart = ({ fields }) => fields.some((field) => PART_LINE.test(field));
/** Vrai si une partie, une reprise ou une fin s'arrête ici. */
export const isSectionEnd = (gap) =>
  Boolean(gap.closes || gap.opens || gap.ending || gap.strong || gap.isLast || hasPart(gap));

/** Réunit ce qui précédait et ce qui suivait une mesure enlevée. */
export function joinGaps(before, after) {
  const isWholeEnding = Boolean(before.ending) && isSectionEnd(after);
  const isWholeRepeat = before.opens && after.closes;
  const fields = hasPart(after)
    ? before.fields.filter((field) => !PART_LINE.test(field))
    : before.fields;
  return {
    isFirst: before.isFirst,
    isLast: after.isLast,
    closes: before.closes || (after.closes && !before.opens),
    opens: after.opens || (before.opens && !after.closes),
    ending: after.ending || (isWholeEnding ? "" : before.ending),
    strong: after.strong || before.strong || (isWholeRepeat ? "||" : ""),
    signs: [...before.signs, ...after.signs],
    inlineFields: [...before.inlineFields, ...after.inlineFields],
    fields: [...fields, ...after.fields],
    hasBreak: before.hasBreak || after.hasBreak,
    isSpaced: before.isSpaced,
  };
}

export function writeGap(gap) {
  const lineBreak = writeLineBreak(gap);
  const start = writeOpening(gap, Boolean(lineBreak)) + gap.inlineFields.join("");
  if (gap.isFirst) return lineBreak + start + (start && " ");
  const signs = (gap.isSpaced ? " " : "") + gap.signs.join("");
  const end = signs + writeClosing(gap, Boolean(lineBreak));
  if (gap.isLast) return end + lineBreak;
  return end + (lineBreak || "") + start + (start || !lineBreak ? " " : "");
}

function writeLineBreak({ fields, hasBreak, isFirst, isLast }) {
  const lines = fields.map((field) => `${field}\n`).join("");
  if (isFirst) return lines;
  if (isLast) return hasBreak ? `\n${lines}` : "";
  return hasBreak ? `\n${lines}` : "";
}

function writeClosing({ closes, opens, strong, isLast }, hasBreak) {
  if (closes) return opens && !hasBreak && !isLast ? "::" : ":|";
  if (strong) return strong;
  return opens && !hasBreak && !isLast ? "" : "|";
}

function writeOpening({ closes, opens, ending, isFirst, isLast }, hasBreak) {
  if (isLast) return "";
  const isWritten = opens && closes && !hasBreak && !isFirst;
  const repeat = opens && !isWritten ? "|:" : "";
  if (!ending) return repeat;
  return repeat || isWritten || hasBreak || isFirst ? `${repeat}[${ending}` : ending;
}
