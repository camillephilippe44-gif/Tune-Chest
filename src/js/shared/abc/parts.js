/**
 * Parties d'une partition (A, A′, B…).
 *
 * - Les accolades sont posées à la main dans l'éditeur, et écrites dans la musique : `P:A` au début,
 *   puis une ligne `P:` sans nom là où aucune autre accolade ne suit. Seules elles se voient.
 * - Sans accolade, les parties sont devinées d'après les reprises, les doubles barres et les mesures
 *   qui se ressemblent : cela sert à couper les lignes et à proposer des passages à travailler.
 *
 * Aucun accès à l'écran.
 */
import { last } from "../lists.js";
import {
  closesRepeat,
  getHeadEnd,
  isPickup,
  opensRepeat,
  readBarLength,
  readMeasures,
} from "./measures.js";

/**
 * Nom d'une accolade sans lettre. Écrit `P:%` : pour les autres logiciels, c'est un commentaire. Une
 * ligne `P:` vide, elle, termine l'accolade d'avant.
 */
export const UNNAMED = "%";
const PART_LINE = /^P:[ \t]*(.*)$/gm;
const PART_LINES = /^P:.*(?:\n|$)/gm;
const STRONG_BAR = /\|\||\|\]|\[\|/;
const LETTERS = 26;
/** Une partie sans reprise se compte par groupes de 8 mesures. */
const PART_BARS = 8;
/** Plus court, ce n'est pas une partie : levée, ou fin écrite à part. */
const MIN_BARS = 2;
const TOLERANCE = 1e-6;
const HALF = 1 / 2;

/**
 * Accolades posées à la main, ou à défaut parties devinées : `{ parts, measures, barLength,
 * isWritten }` ; une partie : `{ name, first, last, barCount }`, avec les numéros de ses mesures.
 */
export function readParts(abc) {
  const { braces, measures } = readBraces(abc);
  const isWritten = braces.length > 0;
  const parts = isWritten ? braces.map(numberUnnamed) : guessParts(abc, measures);
  return { parts, measures, barLength: readBarLength(abc), isWritten };
}

/** Une accolade sans lettre prend un numéro, pour être choisie dans une liste. */
const numberUnnamed = (brace, index) =>
  brace.name === UNNAMED ? { ...brace, name: String(index + 1) } : brace;

/** Parties devinées, sans regarder les accolades. */
export function guessParts(abc, measures) {
  const barLength = readBarLength(abc);
  return nameParts(findParts(measures, barLength), measures).map(({ name, first, last: end }) => ({
    name,
    first,
    last: end,
    barCount: countBars(measures.slice(first, end + 1), barLength),
  }));
}

/** `{ braces, measures }` : accolades posées à la main, dans l'ordre. */
export function readBraces(abc) {
  const measures = readMeasures(abc);
  const barLength = readBarLength(abc);
  const marks = listMarks(abc, measures);
  const braces = marks
    .map(({ first, name }, index) => {
      const end = marks[index + 1]?.first ?? measures.length;
      const barCount = countBars(measures.slice(first, end), barLength);
      return { name, first, last: end - 1, barCount };
    })
    .filter(({ name }) => name);
  return { braces, measures };
}

/** Une levée et la mesure courte qui la complète comptent ensemble pour une. */
export function countBars(measures, barLength) {
  const length = measures.reduce((total, measure) => total + measure.length, 0);
  return Math.max(1, Math.round(length / barLength));
}

/** Lignes `P:` de la musique : `[{ first, name }]` ; sans nom, aucune accolade à partir de là. */
function listMarks(abc, measures) {
  const headEnd = getHeadEnd(abc);
  const lines = [...abc.matchAll(PART_LINE)].filter(({ index }) => index >= headEnd);
  const marks = lines.map(({ index, 1: name }) => {
    const first = measures.findIndex(({ contentStart }) => contentStart > index);
    return { first: first < 0 ? measures.length : first, name: name.trim() };
  });
  // Seul au début, « A » était écrit d'office dans les nouveaux morceaux.
  if (marks.length === 1 && marks[0].first === 0 && marks[0].name === "A") return [];
  return marks.filter(({ first }, index) => marks[index + 1]?.first !== first);
}

/** Récrit toutes les accolades : `[{ first, last, name }]`, numéros de mesures. */
export function writeBraces(abc, braces) {
  const headEnd = getHeadEnd(abc);
  const cleaned = abc.slice(0, headEnd) + abc.slice(headEnd).replace(PART_LINES, "");
  const measures = readMeasures(cleaned);
  const starts = new Set(braces.map(({ first }) => first));
  const marks = braces.flatMap(({ first, last: end, name }) =>
    starts.has(end + 1)
      ? [{ first, name }]
      : [
          { first, name },
          { first: end + 1, name: "" },
        ],
  );
  return marks
    .sort((a, b) => b.first - a.first)
    .reduce((text, { first, name }) => insertMark(text, measures[first], name), cleaned);
}

function insertMark(abc, measure, name) {
  // Après la dernière mesure.
  if (!measure) return `${abc.trimEnd()}\nP:${name}\n`;
  const { start, opening } = measure;
  const line = `P:${name}\n`;
  const music = opening ? abc.slice(getHeadEnd(abc), opening.index) : "";
  const isShared = opensRepeat(opening) && music.trim() && !/[|\]:][ \t\n]*$/.test(music);
  // « :: » ferme une partie et ouvre la suivante : la barre est coupée en deux.
  if (isShared) {
    const after = abc.slice(opening.index + opening.text.length).trimStart();
    return `${abc.slice(0, opening.index).trimEnd()} ${getClosing(opening)}\n${line}|:${after}`;
  }
  const before = abc.slice(0, start);
  if (/(^|\n)[ \t]*$/.test(before)) return before + line + abc.slice(start);
  return `${before.trimEnd()}\n${line}${abc.slice(start)}`;
}
function getClosing(bar) {
  if (closesRepeat(bar)) return ":|";
  return bar.text.startsWith("||") ? "||" : "|";
}

// Parties devinées
/** `[{ first, last, isRepeated }]` */
function findParts(measures, barLength) {
  const parts = joinShortSections(splitSections(measures), measures, barLength);
  return parts.flatMap((part) =>
    part.isRepeated ? [part] : splitByLength(part, measures, barLength),
  );
}

/** Coupe aux reprises et aux doubles barres ; la 2e fin reste avec sa partie. */
function splitSections(measures) {
  const sections = [];
  measures.forEach((measure, index) => {
    const previous = measures[index - 1];
    const isStart = !previous || isBoundary(previous, measure);
    if (isStart) sections.push({ first: index, isRepeated: false });
    const section = last(sections);
    section.last = index;
    section.isRepeated ||= closesRepeat(measure.closing);
  });
  return sections;
}
function isBoundary({ closing }, { opening, ending }) {
  if (Number.parseInt(ending, 10) > 1) return false;
  const bars = [closing, opening];
  const isStrong = bars.some((bar) => bar && STRONG_BAR.test(bar.text));
  return isStrong || bars.some((bar) => closesRepeat(bar) || opensRepeat(bar));
}

function joinShortSections(sections, measures, barLength) {
  const joined = [];
  let waiting = null;
  for (const section of sections) {
    const current = waiting ? { ...section, first: waiting.first } : section;
    waiting = null;
    const length = countLength(current, measures);
    const isShort = length < MIN_BARS * barLength - TOLERANCE;
    if (!isShort) joined.push(current);
    else if (section !== last(sections)) waiting = current;
    else if (joined.length) last(joined).last = current.last;
    else joined.push(current);
  }
  return joined;
}
const countLength = ({ first, last: end }, measures) =>
  measures.slice(first, end + 1).reduce((total, { length }) => total + length, 0);

/** Sans reprise, une nouvelle partie toutes les 8 mesures. */
function splitByLength(part, measures, barLength) {
  const parts = [{ ...part }];
  let length = 0;
  for (let index = part.first; index < part.last; index++) {
    length += measures[index].length;
    if (length < PART_BARS * barLength - TOLERANCE) continue;
    const rest = countLength({ first: index + 1, last: part.last }, measures);
    if (rest < MIN_BARS * barLength) break;
    last(parts).last = index;
    parts.push({ ...part, first: index + 1 });
    length = 0;
  }
  return parts;
}

/** Une partie qui reprend celle d'avant en la variant porte la même lettre : A, A'. */
function nameParts(parts, measures) {
  let letter = -1;
  let model = null;
  return parts.map((part) => {
    const isSimple = model && !part.isRepeated && !model.isRepeated;
    if (isSimple && areAlike(model, part)) return { ...part, name: `${getLetter(letter)}'` };
    letter += 1;
    model = part;
    return { ...part, name: getLetter(letter) };
  });

  function areAlike(first, second) {
    const texts = listTexts(first);
    const others = listTexts(second);
    const same = texts.filter((text, index) => text === others[index]).length;
    return texts[0] === others[0] && same >= texts.length * HALF;
  }
  /** Mesures à comparer, sans la levée. */
  function listTexts({ first, last: end }) {
    const texts = measures.slice(first, end + 1);
    const [pickup, next] = texts;
    return (next && pickup.length < next.length ? texts.slice(1) : texts).map(({ text }) => text);
  }
}
const getLetter = (index) => String.fromCharCode(65 + (index % LETTERS));

const VOICE = /^(?:V:|\[V:)\s*([^\s\]]+)/;
/** Les autres voix deviennent des espaces : les positions des notes ne changent pas. */
export function keepFirstVoice(abc) {
  const headEnd = getHeadEnd(abc);
  let first = null;
  let current = null;
  const lines = abc.slice(headEnd).split("\n");
  const kept = lines.map((line) => {
    current = VOICE.exec(line)?.[1] ?? current;
    first ??= current;
    return current === first ? line : " ".repeat(line.length);
  });
  return abc.slice(0, headEnd) + kept.join("\n");
}

/**
 * Va à la ligne au début de chaque partie, pour les partitions annotées au stylet sur ce dessin
 * (versions 6.12 et 6.13). Avec des paroles ou plusieurs voix : inchangé.
 */
export function startPartsOnNewLine(abc) {
  if (/^[Vw]:/m.test(abc)) return abc;
  const { parts, measures } = readParts(abc);
  const headEnd = getHeadEnd(abc);
  const isInsideLine = (start) =>
    abc.slice(Math.max(headEnd, abc.lastIndexOf("\n", start - 1) + 1), start).trim();
  return parts
    .slice(1)
    .map(({ first }) => measures[first].start)
    .filter(isInsideLine)
    .reduceRight((text, start) => `${text.slice(0, start).trimEnd()}\n${text.slice(start)}`, abc);
}

/** Où aller à la ligne : à chaque accolade ou partie devinée, puis toutes les 4 mesures. */
export function listLineStarts(abc, barsPerLine) {
  const { braces, measures } = readBraces(abc);
  const barLength = readBarLength(abc);
  const sections = listSections(braces, guessParts(abc, measures), measures.length);
  return sections.flatMap((first, index) => {
    const starts = [measures[first].start];
    const counted = measures
      .slice(first, sections[index + 1])
      .filter((measure, place) => place > 0 || !isPickup(measures, first, barLength));
    counted.forEach((measure, place) => {
      const isAlone = place === counted.length - 1;
      if (place && place % barsPerLine === 0 && !isAlone) starts.push(measure.start);
    });
    return starts;
  });
}

/** Premières mesures des lignes à commencer. Rien n'est coupé à l'intérieur d'une accolade. */
function listSections(braces, guessed, measureCount) {
  const isInBrace = (index) => braces.some(({ first, last: end }) => first < index && index <= end);
  const edges = braces.flatMap(({ first, last: end }) => [first, end + 1]);
  const free = guessed.map(({ first }) => first).filter((first) => !isInBrace(first));
  const sections = new Set([...edges, ...free].filter((first) => first < measureCount));
  return [...sections].sort((a, b) => a - b);
}
