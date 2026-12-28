/** Compte les parties et les mesures d'une partition ABC, reprises déroulées. C'est une estimation. */
const NOTE = /[A-Ga-gz]/;
const NOTE_OR_REST = /[A-Ga-gzZx]/;
/** Fin de partie : reprise, double barre ou barre finale. */
const PART_END = /:\|+(?!\s*\[?[12])|\|\||\|\]/g;
const FIRST_ENDING = /(?:\||\[)\s*1(?=\s|[A-Ga-g~(^_=])/;
const SECOND_ENDING = /(?:\||\[)\s*2(?=\s|[A-Ga-g~(^_=])/;
const REPEAT_START = /^\s*(\|\|?:|::|\|:)/;
/** En dessous de cette part de la longueur habituelle, la première mesure est une levée. */
const PICKUP_RATIO = 0.65;
const DEFAULT_BAR_LENGTH = 8;

/** Rend `{ parts, bars }` ; des zéros si la partition est illisible. */
export function countPartsAndBars(abc) {
  try {
    const parts = splitParts(readMusic(abc));
    if (!parts.length) return { parts: 1, bars: 0 };
    const usualLength = findUsualBarLength(parts);
    const bars = parts.reduce((total, part) => total + countPlayedBars(part, usualLength), 0);
    return { parts: parts.length, bars };
  } catch {
    return { parts: 0, bars: 0 };
  }
}

/** La musique seule : sans en-tête, commentaires, accords, ornements ni petites notes. */
function readMusic(abc) {
  const lines = abc.replace(/\r/g, "").split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  return lines
    .slice(keyLine + 1)
    .map((line) => line.replace(/%.*$/, ""))
    .filter((line) => !/^[A-Za-z]:/.test(line))
    .join(" ")
    .replace(/"[^"]*"|![^!\s|]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]/g, " ")
    .replace(/\s+/g, " ");
}

/** `[{ text, end }]` ; `end` : le signe qui ferme la partie, vide pour une fin non fermée. */
function splitParts(music) {
  const parts = [];
  let start = 0;
  for (const match of music.matchAll(PART_END)) {
    parts.push({ text: music.slice(start, match.index), end: match[0] });
    start = match.index + match[0].length;
  }
  const rest = music.slice(start);
  if (NOTE.test(rest.replace(/(\||\[)\s*[12]/g, ""))) parts.push({ text: rest, end: "" });
  return parts.filter(({ text }) => NOTE.test(text));
}

/** Longueur médiane d'une mesure, en caractères. */
function findUsualBarLength(parts) {
  const lengths = parts
    .flatMap(({ text }) => text.split("|").map(getBarLength))
    .filter((length) => length > 1)
    .sort((a, b) => a - b);
  return lengths[lengths.length >> 1] || DEFAULT_BAR_LENGTH;
}
const getBarLength = (bar) => bar.replace(/[\s:]/g, "").length;

function countPlayedBars({ text, end }, usualLength) {
  const music = removePickup(text, usualLength);
  const first = music.search(FIRST_ENDING);
  const second = music.search(SECOND_ENDING);
  const isRepeated = end.startsWith(":") || second >= 0 || REPEAT_START.test(text);
  const times = isRepeated ? 2 : 1;
  if (first < 0) return times * countBars(music);
  const firstEnding = countBars(music.slice(first, second > first ? second : music.length));
  const secondEnding = second > first ? countBars(music.slice(second)) : firstEnding;
  return times * countBars(music.slice(0, first)) + firstEnding + secondEnding;
}

const countBars = (music) => music.split(/\||\[\|/).filter((bar) => NOTE_OR_REST.test(bar)).length;

function removePickup(text, usualLength) {
  const bars = text.split("|");
  const first = bars.findIndex((bar) => NOTE.test(bar));
  if (first < 0 || bars.filter((bar) => NOTE.test(bar)).length <= 2) return text;
  if (getBarLength(bars[first]) >= PICKUP_RATIO * usualLength) return text;
  bars[first] = "";
  return bars.join("|");
}
