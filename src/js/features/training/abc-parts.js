/** Découpe d'une partition pour l'entraînement : parties A, B…, ou phrases à répéter. */

const PART_LINE = /^P:.*$/m;
const LYRICS_LINE = /^\s*[wW]:/;
/** Barres qui terminent une partie : reprise, double barre, fin. */
const SECTION_END = /:\|:|::|:\|\]?|\|\]|\|\|/g;
const SECOND_ENDING = /^\s*\|?\s*\[?\s*2/;
const REPEATS_ON_BOTH_SIDES = ["::", ":|:"];

const removeChords = (music) => music.replace(/"[^"]*"/g, "");
const hasNotes = (music) => /[A-Ga-g]/.test(removeChords(music));
const hasSounds = (music) => /[A-Ga-gzZx]/.test(removeChords(music));

/** En-tête (jusqu'à la tonalité) et musique, sans les paroles. */
function splitHeader(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  const music = lines.slice(keyLine + 1).filter((line) => !LYRICS_LINE.test(line));
  return { header: lines.slice(0, keyLine + 1).join("\n"), music: music.join("\n") };
}

/** Rend `[{ name: "A", abc }]`, ou une liste vide si la partition n'a qu'une partie. */
export function splitParts(abc) {
  const { header, music } = splitHeader(abc);
  if (!header) return [];
  const sections = PART_LINE.test(music)
    ? music.split(new RegExp(PART_LINE, "gm"))
    : splitAtBarLines(music);
  const parts = sections.filter(hasNotes);
  if (parts.length < 2) return [];
  return parts.map((part, index) => ({
    name: String.fromCharCode(65 + index),
    abc: `${header}\n${part.trim()}\n`,
  }));
}

function splitAtBarLines(music) {
  const sections = [];
  let opening = "";
  let start = 0;
  for (const { 0: barLine, index } of music.matchAll(SECTION_END)) {
    const end = index + barLine.length;
    if (SECOND_ENDING.test(music.slice(end))) continue;
    sections.push(opening + music.slice(start, end));
    opening = REPEATS_ON_BOTH_SIDES.includes(barLine) ? "|:" : "";
    start = end;
  }
  return [...sections, opening + music.slice(start)];
}

/** Question-réponse : chaque phrase de `bars` mesures est suivie d'autant de silence. */
export function createCallAndResponse(abc, bars, repeats) {
  const { header, music } = splitHeader(abc);
  const measures = listMeasures(music);
  const silence = new Array(bars).fill(`z${countUnitsPerBar(header)}`).join("|");
  const lines = [];
  for (let start = 0; start < measures.length; start += bars) {
    const phrase = measures.slice(start, start + bars).join("|");
    for (let count = 0; count < repeats; count++) lines.push(`${phrase}|${silence}|`);
  }
  const plainHeader = header.replace(new RegExp(PART_LINE, "gm"), "");
  return `${plainHeader}\n${lines.join("\n")}\n`;
}

/** Mesures dans l'ordre écrit, sans reprises ni numéros de fins. */
const listMeasures = (music) =>
  music
    .replace(/\|\s*\[?\s*[12](,\d)*\s*/g, "|")
    .replace(/\[\s*[12]\s*/g, "")
    .replace(/:\|:|::|:\||\|:/g, "|")
    .replace(/\|\]|\|\|/g, "|")
    .replace(/\n/g, " ")
    .split("|")
    .map((measure) => measure.trim())
    .filter(hasSounds);

/** Longueur d'une mesure, dans l'unité de la partition. */
function countUnitsPerBar(header) {
  const meter = /^M:\s*(\d+)\s*\/\s*(\d+)/m.exec(header);
  const barLength = meter ? meter[1] / meter[2] : 1;
  const unit = /^L:\s*1\s*\/\s*(\d+)/m.exec(header);
  const unitsPerWhole = unit ? Number(unit[1]) : barLength < 0.75 ? 16 : 8;
  return Math.round(barLength * unitsPerWhole);
}
