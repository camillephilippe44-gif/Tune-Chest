/** Question-réponse : la partition est coupée en phrases, suivies d'un silence. */

const PART_LINE = /^P:.*$/m;
/** Paroles et noms de parties. */
const SILENT_LINE = /^\s*[wWP]:/;
const removeChords = (music) => music.replace(/"[^"]*"/g, "");
const hasSounds = (music) => /[A-Ga-gzZx]/.test(removeChords(music));

/** En-tête (jusqu'à la tonalité) et musique, sans les paroles. */
function splitHeader(abc) {
  const lines = String(abc || "")
    .replace(/\r/g, "")
    .split("\n");
  const keyLine = lines.findIndex((line) => line.startsWith("K:"));
  const music = lines.slice(keyLine + 1).filter((line) => !SILENT_LINE.test(line));
  return { header: lines.slice(0, keyLine + 1).join("\n"), music: music.join("\n") };
}

/** Chaque phrase de `bars` mesures est suivie d'autant de silence. */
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
