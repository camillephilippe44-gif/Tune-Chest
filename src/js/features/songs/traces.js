/**
 * Traits au stylet sur les paroles : `song.lnk`, liste de `{ id, c, w, t, l, m, p }`.
 * Chaque trait est accroché à un mot : `l` ligne, `t` début du texte de la ligne, `m` mot.
 * Les points `p` sont en centièmes de la taille du texte.
 */
import { drawTraceOutline } from "../../shared/legacy-songs.js";
import { getLineMark, listWords } from "./song-text.js";

const SVG = "http://www.w3.org/2000/svg";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Traits de chaque mot : `Map(ligne → Map(mot → traits))`. */
export function groupTraces(traces, lines) {
  const marks = lines.map(getLineMark);
  const wordCounts = lines.map((line) => listWords(line).length);
  const groups = new Map();
  for (const trace of traces || []) {
    const line = findWordLine(findLine(trace, marks), wordCounts);
    if (line === undefined) continue;
    const word = Math.min(trace.m, wordCounts[line] - 1);
    if (!groups.has(line)) groups.set(line, new Map());
    const words = groups.get(line);
    words.set(word, [...(words.get(word) || []), trace]);
  }
  return groups;
}

/** La ligne a pu bouger : on prend la plus proche qui a le même texte. */
function findLine({ l: savedLine, t: mark }, marks) {
  if (marks[savedLine] === mark) return savedLine;
  const distance = (line) => Math.abs(line - savedLine);
  const same = marks.flatMap((text, line) => (text === mark ? [line] : []));
  return same.reduce((best, line) => (distance(line) < distance(best) ? line : best), same[0]);
}

function findWordLine(line = 0, wordCounts) {
  const start = Math.max(0, Math.min(line, wordCounts.length - 1));
  for (let distance = 0; distance < wordCounts.length; distance++) {
    if (wordCounts[start - distance]) return start - distance;
    if (wordCounts[start + distance]) return start + distance;
  }
  return undefined;
}

export function createTraceLayer(traces = []) {
  const layer = document.createElementNS(SVG, "svg");
  layer.setAttribute("class", "lyrics-traces");
  layer.setAttribute("viewBox", "0 0 100 100");
  layer.setAttribute("aria-hidden", "true");
  layer.append(...traces.map(createTracePath));
  return layer;
}

export function createTracePath(trace) {
  const path = document.createElementNS(SVG, "path");
  path.dataset.trace = trace.id;
  path.setAttribute("d", drawTraceOutline(trace));
  path.setAttribute("fill", HEX_COLOR.test(trace.c) ? trace.c : "currentColor");
  return path;
}
