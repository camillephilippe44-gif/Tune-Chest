/**
 * Paroles d'une chanson avec leur mise en forme. Aucun accès à l'écran.
 *
 * Modèle : `{ text, formats, alignments }`. `formats` a une case par caractère (texte vide, ou
 * réglages écrits en JSON) ; `alignments` a une case par ligne.
 * Dans la chanson : `ltx` est le texte, `lfm` la mise en forme `{ h, r, a }`, où `h` est l'empreinte
 * du texte, `r` la liste `[début, longueur, réglages]` et `a` une lettre par ligne.
 */
import { getPartTitle, hasChordInText, isChordLine, normalizeText } from "./song-text.js";

const ALIGNMENTS = "lcrj";
const NO_ALIGNMENT = ".";
const isAlignment = (letter) => Boolean(letter) && ALIGNMENTS.includes(letter);

export function hashText(text) {
  let hash = 7;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return `${text.length}.${hash.toString(36)}`;
}

export function readLyrics(song) {
  const text = normalizeText(song.ltx);
  const formats = new Array(text.length).fill("");
  const alignments = text.split("\n").map(() => "");
  const saved = readFormatting(song.lfm);
  // Texte modifié ailleurs : sa mise en forme ne correspond plus.
  if (saved?.h !== hashText(text)) return { text, formats, alignments };
  for (const [start, length, format] of saved.r || []) {
    formats.fill(JSON.stringify(format), start, Math.min(start + length, formats.length));
  }
  [...String(saved.a || "")].forEach((letter, line) => {
    if (isAlignment(letter) && line < alignments.length) alignments[line] = letter;
  });
  return { text, formats, alignments };
}

function readFormatting(json) {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

export function writeLyrics(song, { text, formats, alignments }) {
  if (text) song.ltx = text;
  else {
    delete song.ltx;
    delete song.lweb;
  }
  const ranges = listRanges(formats, 0, formats.length)
    .filter(({ format }) => format)
    .map(({ start, end, format }) => [start, end - start, JSON.parse(format)]);
  const letters = alignments.some(isAlignment)
    ? alignments.map((letter) => letter || NO_ALIGNMENT).join("")
    : "";
  if (ranges.length || letters) {
    song.lfm = JSON.stringify({ h: hashText(text), r: ranges, a: letters });
  } else delete song.lfm;
}

/** Suites de caractères de même format : `{ start, end, format }`. */
export function listRanges(formats, start, end) {
  const ranges = [];
  for (let i = start; i < end;) {
    let next = i + 1;
    while (next < end && formats[next] === formats[i]) next++;
    ranges.push({ start: i, end: next, format: formats[i] });
    i = next;
  }
  return ranges;
}

/** Position du premier caractère de chaque ligne. */
export function listLineStarts(lines) {
  let position = 0;
  return lines.map((line) => {
    const start = position;
    position += line.length + 1;
    return start;
  });
}

/** Assemble des lignes `{ text, formats, alignment }` en un modèle. */
export function joinLines(lines) {
  return {
    text: lines.map(({ text }) => text).join("\n"),
    formats: lines.flatMap((line, index) => (index ? ["", ...line.formats] : line.formats)),
    alignments: lines.map(({ alignment }) => alignment || ""),
  };
}

function splitLines({ text, formats, alignments }) {
  const lines = text.split("\n");
  const starts = listLineStarts(lines);
  return lines.map((line, index) => ({
    text: line,
    formats: formats.slice(starts[index], starts[index] + line.length),
    alignment: alignments[index],
  }));
}

/** Range dans le texte les accords écrits sur une ligne au-dessus des mots. */
export function storeChordsInText(model) {
  const lines = splitLines(model);
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const next = lines[i + 1];
    if (next && isChordLineAbove(lines[i].text, next.text)) {
      result.push(mergeChords(lines[i].text, next));
      i++;
    } else result.push(lines[i]);
  }
  return result.length === lines.length ? model : joinLines(result);
}

const isChordLineAbove = (line, next) =>
  Boolean(next.trim()) &&
  isChordLine(line) &&
  !getPartTitle(next) &&
  !isChordLine(next) &&
  !hasChordInText(next);

function mergeChords(chordLine, line) {
  let text = "";
  const formats = [];
  let copied = 0;
  const copyUntil = (end) => {
    text += line.text.slice(copied, end);
    formats.push(...line.formats.slice(copied, end));
    copied = Math.max(copied, end);
  };
  const add = (extra) => {
    text += extra;
    formats.push(...Array(extra.length).fill(""));
  };
  for (const match of chordLine.matchAll(/\S+/g)) {
    const position = findWordStart(line.text, match.index);
    copyUntil(Math.min(position, line.text.length));
    if (position >= line.text.length) add(" ");
    add(`[${match[0]}]`);
  }
  copyUntil(line.text.length);
  return { text, formats, alignment: line.alignment };
}

/** Un accord écrit à une lettre près du début d'un mot appartient à ce mot. */
function findWordStart(text, position) {
  if (position >= text.length) return position;
  const isLetter = (index) => /\S/.test(text[index]);
  if (position > 1 && isLetter(position) && isLetter(position - 1) && !isLetter(position - 2)) {
    return position - 1;
  }
  const gap = /^\s{1,2}(?=\S)/.exec(text.slice(position));
  return gap ? position + gap[0].length : position;
}
