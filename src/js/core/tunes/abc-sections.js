/** Musique d'une partition ABC, coupée en parties aux reprises et aux doubles barres. */
const IGNORED = /"[^"]*"|![^!\s|]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]/g;
/** Fin d'une partie : reprise, double barre ou barre finale ; pas la barre d'une 1re fois. */
const PART_END = /:\|+(?!\s*\[?[12])|::|\|\||\|\]/g;
/** Reprise qui s'ouvre sans que la partie d'avant soit fermée : « …|2 ABcd|: ». */
const REPEAT_OPENING = /[^:|]\|(?=:)/g;
const ENDING_MARKS = /(\||\[)\s*[12]/g;
/** Avant une reprise, une seule mesure est une levée. */
const PICKUP_BARS = 1;

const SHORT_PART = 8;
const LONG_PART = 16;
/** Jusqu'à cette longueur, les parties font 8 mesures : single reels, polkas, slides… */
const LONGEST_SHORT_TUNE = 24;
/** Marge pour une levée comptée en trop, ou une mesure oubliée. */
const MARGIN = 2;

const hasNotes = (text) => /[A-Ga-gz]/.test(text);

/** La musique seule : sans en-tête, commentaires, accords, ornements ni petites notes. */
export function readMusic(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  if (keyLine < 0) return "";
  return lines
    .slice(keyLine + 1)
    .map((line) => line.replace(/%.*$/, ""))
    .filter((line) => !/^[A-Za-z]:/.test(line))
    .join(" ")
    .replace(IGNORED, " ")
    .replace(/\s+/g, " ");
}

/** `[{ text, end }]` ; `end` : le signe qui ferme la partie, vide pour une fin non fermée. */
export function splitParts(music) {
  const parts = [];
  let start = 0;
  for (const match of music.matchAll(PART_END)) {
    addPart(music.slice(start, match.index), match[0]);
    start = match.index + match[0].length;
  }
  const rest = music.slice(start);
  if (hasNotes(rest.replace(ENDING_MARKS, ""))) addPart(rest, "");
  return parts.filter(({ text }) => hasNotes(text));

  function addPart(text, end) {
    let first = 0;
    for (const match of text.matchAll(REPEAT_OPENING)) {
      const index = match.index + 1;
      const before = text.slice(first, index);
      if (before.split("|").filter(hasNotes).length <= PICKUP_BARS) continue;
      parts.push({ text: before, end: "|" });
      first = index;
    }
    parts.push({ text: text.slice(first), end });
  }
}

/**
 * Longueur des parties d'un morceau dont on ne connaît que les mesures jouées : en musique
 * irlandaise, 2 parties de 16 mesures, ou de 8 pour un morceau court comme un single reel.
 */
export const getUsualPartLength = (playedBars) =>
  playedBars <= LONGEST_SHORT_TUNE + MARGIN ? SHORT_PART : LONG_PART;

/** Nombre de parties d'un morceau écrit d'un seul tenant ; `writtenBars` : sans les reprises. */
export function guessPartCount(playedBars, writtenBars) {
  if (writtenBars < LONG_PART - MARGIN) return 1;
  return Math.max(2, Math.round(playedBars / getUsualPartLength(playedBars)));
}
