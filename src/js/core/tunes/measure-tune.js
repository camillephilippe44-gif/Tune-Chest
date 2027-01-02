/** Compte les parties et les mesures d'une partition ABC, reprises déroulées. C'est une estimation. */
import { guessPartCount, readMusic, splitParts } from "./abc-sections.js";

const NOTE = /[A-Ga-gz]/;
const NOTE_OR_REST = /[A-Ga-gzZx]/;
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
    // D'un seul tenant, sans aucune coupure écrite : au moins deux parties.
    const [only, ...others] = parts;
    if (others.length) return { parts: parts.length, bars };
    const written = isRepeated(only) ? bars / 2 : bars;
    return { parts: guessPartCount(bars, written), bars };
  } catch {
    return { parts: 0, bars: 0 };
  }
}

/** Mesures jouées de chaque partie ; vide si la partition est illisible. */
export function measureParts(abc) {
  try {
    const parts = splitParts(readMusic(abc));
    const usualLength = findUsualBarLength(parts);
    return parts.map((part) => countPlayedBars(part, usualLength));
  } catch {
    return [];
  }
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

const isRepeated = ({ text, end }) =>
  end.startsWith(":") || SECOND_ENDING.test(text) || REPEAT_START.test(text);

function countPlayedBars({ text, end }, usualLength) {
  const music = removePickup(text, usualLength);
  const first = music.search(FIRST_ENDING);
  const second = music.search(SECOND_ENDING);
  const times = isRepeated({ text, end }) ? 2 : 1;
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
