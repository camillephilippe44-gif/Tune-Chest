/**
 * Mesures d'une partition, lues dans le texte ABC, avec leur durée. Aucun accès à l'écran.
 *
 * Une mesure : `{ start, contentStart, contentEnd, end, opening, closing, ending, length, text }`.
 * `start` : où couper le texte pour qu'une partie commence là (avant `|:`) ; `opening`, `closing` :
 * barres `{ index, text }` ou `null` ; `ending` : numéro de fin ; `text` : notes seules, à comparer.
 */
import { getUnit, toWholeNotes } from "./lengths.js";

const FIELD_LINE = /^\s*(?:[A-Za-z]:(?![|:])|%)/;
/** À ignorer | n-olet | barre | note, silence ou accord, et sa durée. */
const TOKEN = new RegExp(
  [
    '"[^"]*"|![^!\\s|]*!|\\{[^}]*\\}|\\[[A-Za-z]:[^\\]]*\\]',
    "\\((\\d)(?::\\d*){0,2}",
    "((?:\\||:(?=[:|])|\\[\\|)[|:\\]]*)",
    "(\\[[^\\]\\d|:][^\\]]*\\]|[\\^_=]*[A-Ga-gxz][,']*)([\\d/]*)",
  ].join("|"),
  "g",
);
const ENDING = /^\s*\[?(\d[\d,.-]*)(?![\d/])\s*/;
const TUPLET_RATIOS = { 2: 3 / 2, 3: 2 / 3, 4: 3 / 4, 6: 2 / 6, 8: 3 / 8 };
const TOLERANCE = 1e-6;

/** Position qui suit l'en-tête. */
export function getHeadEnd(abc) {
  const key = /^K:.*$/m.exec(abc);
  return key ? key.index + key[0].length + 1 : 0;
}

/** Barre qui finit ou commence une reprise : « :| », « |: », et « :: » pour les deux. */
export const closesRepeat = (bar) => Boolean(bar) && /:\||::/.test(bar.text);
export const opensRepeat = (bar) => Boolean(bar) && /\|:|::/.test(bar.text);
/** Elle appartient à la partie qui suit. */
const opensOnly = (bar) => !closesRepeat(bar) && (opensRepeat(bar) || bar.text.startsWith("[|"));

/** Durée d'une mesure entière, en rondes, d'après `M:`. */
export function readBarLength(abc) {
  const [, beats, unit] = /^M:\s*(\d+)\s*\/\s*(\d+)/m.exec(abc) || [];
  return beats ? beats / unit : 1;
}
/** Vrai si la mesure est une levée : plus courte que le chiffrage et que la mesure suivante. */
export function isPickup(measures, index, barLength) {
  const { length } = measures[index];
  const next = measures[index + 1];
  return length < barLength - TOLERANCE && Boolean(next) && length < next.length - TOLERANCE;
}
/** Vrai si une fin écourtée et une levée font ensemble une mesure. */
export const completes = (ending, pickup, barLength) =>
  Math.abs(ending.length + pickup.length - barLength) < TOLERANCE;
/** Numéro de la mesure qui contient une position du texte ; -1 avant la première. */
export const findMeasureAt = (measures, position) =>
  measures.filter(({ contentStart }) => contentStart <= position).length - 1;

/** Champs, paroles et commentaires remplacés par des espaces : les positions ne changent pas. */
function hideFields(abc) {
  const headEnd = getHeadEnd(abc);
  const music = abc
    .slice(headEnd)
    .split("\n")
    .map((line) => (FIELD_LINE.test(line) ? " ".repeat(line.length) : line))
    .join("\n");
  return " ".repeat(Math.min(headEnd, abc.length)) + music;
}

export function readMeasures(abc) {
  const music = hideFields(abc);
  const unit = getUnit(abc);
  const measures = [];
  let current = { ...createMeasure(null), isFirst: true };
  let tuplet = { count: 0, ratio: 1 };
  for (const match of music.matchAll(TOKEN)) {
    const [content, tupletSize, barLine, note, length] = match;
    if (tupletSize) {
      tuplet = { count: Number(tupletSize), ratio: TUPLET_RATIOS[tupletSize] || 1 };
    } else if (note) {
      const ratio = tuplet.count > 0 ? tuplet.ratio : 1;
      tuplet.count -= 1;
      addNote(current, content, toWholeNotes(length, unit) * ratio);
    } else if (barLine) {
      const bar = { index: match.index, text: barLine };
      if (current.text) {
        measures.push(closeMeasure(current, music, bar));
        current = createMeasure(bar);
      } else current.opening = bar;
      const ending = ENDING.exec(music.slice(bar.index + barLine.length));
      if (ending) current.ending = ending[1];
    }
  }
  if (current.text) measures.push(closeMeasure(current, music, null));
  return measures;
}

const createMeasure = (opening) => ({ opening, ending: "", length: 0, text: "" });

function addNote(measure, content, length) {
  measure.text += content;
  measure.length += length;
}

function closeMeasure(measure, music, closing) {
  const { opening, isFirst } = measure;
  const afterBar = opening ? opening.index + opening.text.length : 0;
  const afterEnding = afterBar + ((opening && ENDING.exec(music.slice(afterBar))?.[0].length) || 0);
  const contentStart = afterEnding + /^\s*/.exec(music.slice(afterEnding))[0].length;
  const isWithBar = opening && (isFirst || opensOnly(opening));
  return {
    ...measure,
    start: isWithBar ? opening.index : contentStart,
    contentStart,
    contentEnd: closing ? closing.index : music.trimEnd().length,
    end: closing ? closing.index + closing.text.length : music.trimEnd().length,
    closing,
  };
}
