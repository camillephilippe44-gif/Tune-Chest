/** Découpe d'une partition ABC : en-têtes, début, dernière mesure. Aucun accès à l'écran. */
import { removeLineMarks } from "../../shared/abc/line-marks.js";

const HAS_NOTE = /[A-Ga-gz]/;
const FIELD = /^[A-Za-z]:/;
const FINAL_BAR = /^([\s\S]*?)(\|\]|:\|\]?|\|\||\|)$/;
const BAR_LINE = /(\|\]|\[\||\|\||::\d?|:\|\d?|\|:|\|\d?|\[\d)/g;
/** Une première mesure plus courte que ça par rapport aux autres est une levée. */
const PICKUP_RATIO = 0.65;
const USUAL_BAR_LENGTH = 8;

const splitLines = (abc) =>
  String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
const findKeyLine = (lines) => lines.findIndex((line) => line.startsWith("K:"));
const removeComment = (line) => removeLineMarks(line.replace(/%.*$/, ""));

/** Mesures qui contiennent des notes ou des silences. */
export const listBars = (text) =>
  String(text || "")
    .split("|")
    .filter((bar) => HAS_NOTE.test(bar));

/** Tout ce qui précède la musique, ligne K: comprise. */
export function getHeaders(abc) {
  const lines = splitLines(abc);
  return lines.slice(0, findKeyLine(lines) + 1).join("\n");
}

/** Musique sur une seule ligne, sans la barre du début ni celle de la fin. */
export function getMelody(abc) {
  const lines = splitLines(abc);
  const keyLine = findKeyLine(lines);
  if (keyLine < 0) return "";
  return lines
    .slice(keyLine + 1)
    .map((line) => removeComment(line).trim())
    .filter((line) => line && !FIELD.test(line))
    .join(" ")
    .replace(/^\|+:?\s*/, "")
    .replace(/\s*(\|\]|:\|\]?|\|\||\|)\s*$/, "")
    .trim();
}

/** Les premières mesures seulement, levée comprise. */
export function takeOpening(abc, barCount = 4) {
  const lines = splitLines(abc);
  const keyLine = findKeyLine(lines);
  if (keyLine < 0) return abc;
  const headers = lines.slice(0, keyLine + 1);
  const findHeader = (name) => (headers.find((line) => line.startsWith(`${name}:`)) || "").trim();
  const bars = lines
    .slice(keyLine + 1)
    .map(removeComment)
    .filter((line) => !FIELD.test(line))
    .join(" ")
    .replace(/\s+/g, " ")
    .split("|");
  const opening = bars.slice(0, findOpeningEnd(bars, barCount)).join("|").replace(/\s+$/, "");
  return ["X:1", findHeader("M"), findHeader("L"), findHeader("K"), `${opening}|]`]
    .filter(Boolean)
    .join("\n");
}

function findOpeningEnd(bars, barCount) {
  const playedBars = bars.flatMap((bar, index) => (HAS_NOTE.test(bar) ? [index] : []));
  const counted = startsWithPickup(bars, playedBars) ? playedBars.slice(1) : playedBars;
  return counted.length < barCount ? bars.length : counted[barCount - 1] + 1;
}

function startsWithPickup(bars, playedBars) {
  if (playedBars.length <= 2) return false;
  const measure = (bar) => bar.replace(/[\s:]/g, "").length;
  const lengths = bars
    .map(measure)
    .filter((length) => length > 1)
    .sort((a, b) => a - b);
  const median = lengths[lengths.length >> 1] || USUAL_BAR_LENGTH;
  return measure(bars[playedBars[0]]) < PICKUP_RATIO * median;
}

/**
 * Isole la dernière mesure. Rend `{ bar, replaceWith }` : la mesure, et une fonction qui rend la
 * partition avec une autre à sa place. `null` si la partition n'a pas de fin reconnaissable.
 */
export function splitLastBar(abc) {
  const lines = splitLines(abc);
  const lineIndex = findLastMusicLine(lines);
  if (lineIndex < 0) return null;
  const line = removeComment(lines[lineIndex]).replace(/\s+$/, "");
  const [, music, finalBar] = FINAL_BAR.exec(line) || [null, line, ""];
  const lastBarLine = [...music.matchAll(BAR_LINE)].pop();
  const start = lastBarLine ? lastBarLine.index + lastBarLine[0].length : 0;
  const bar = music.slice(start).trim();
  if (!bar) return null;
  const replaceWith = (newBar) =>
    lines
      .map((text, index) =>
        index === lineIndex ? `${music.slice(0, start)} ${newBar} ${finalBar || "|"}` : text,
      )
      .join("\n");
  return { bar, replaceWith };
}

function findLastMusicLine(lines) {
  const keyLine = findKeyLine(lines);
  if (keyLine < 0) return -1;
  for (let index = lines.length - 1; index > keyLine; index--) {
    const line = removeComment(lines[index]).trim();
    if (line && !FIELD.test(line)) return index;
  }
  return -1;
}
