/** Accords écrits entre guillemets au-dessus des notes d'une partition ABC : `"Am"A2B2`. Pur. */
const QUOTED = /"[^"]*"/g;
/** Un texte entre guillemets qui commence autrement est une indication : `"^lentement"`. */
const CHORD_START = /^"[A-G]/;
const WORDS_LINE = /^\s*[wW]:/;
const CHORD_NAME = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|\+|-|°|ø|b|#|\d)*(?:\/[A-G][#b]?)?$/;

export const isChordName = (text) => CHORD_NAME.test(text);

/** Partition sans ses accords ; `removed` : `[{ position, text }]`, place de chacun dans `abc`. */
export function extractChords(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyIndex = lines.findIndex((line) => line.startsWith("K:"));
  if (keyIndex < 0) return { abc: String(abc || ""), removed: [] };
  const removed = [];
  let start = 0;
  const cleaned = lines.map((line, index) => {
    const hasMusic = index > keyIndex && !WORDS_LINE.test(line);
    const text = hasMusic ? removeChords(line, start, removed) : line;
    start += text.length + 1;
    return text;
  });
  return { abc: cleaned.join("\n"), removed };
}
function removeChords(line, start, removed) {
  let removedLength = 0;
  return line.replace(QUOTED, (text, position) => {
    if (!CHORD_START.test(text)) return text;
    removed.push({ position: start + position - removedLength, text });
    removedLength += text.length;
    return "";
  });
}

export const removeWrittenChords = (abc) => extractChords(abc).abc;
export const hasWrittenChords = (abc) => extractChords(abc).removed.length > 0;
