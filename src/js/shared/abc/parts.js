/**
 * Parties d'une partition (A, A′, B…), comme sur les grilles. Elles sont reconnues toutes seules
 * d'après les reprises, les doubles barres et les mesures qui se ressemblent ; des lignes `P:` dans
 * la musique, écrites quand la personne les corrige, remplacent ce calcul. Aucun accès à l'écran.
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
 * `{ parts, measures, barLength, isWritten }` ; une partie : `{ name, first, last, barCount }`, avec
 * les numéros de ses mesures. `isWritten` : la personne a posé ou corrigé ses parties.
 */
export function readParts(abc) {
  const measures = readMeasures(abc);
  const barLength = readBarLength(abc);
  const written = listWrittenParts(abc, measures);
  const isWritten = written.length > 1 || (written.length === 1 && written[0].name !== "A");
  const starts = isWritten ? written : nameParts(findParts(measures, barLength), measures);
  const parts = starts.map(({ first, name }, index) => {
    const end = starts[index + 1]?.first ?? measures.length;
    const barCount = countBars(measures.slice(first, end), barLength);
    return { name, first, last: end - 1, barCount };
  });
  return { parts, measures, barLength, isWritten };
}

/** Une levée et la mesure courte qui la complète comptent ensemble pour une. */
export function countBars(measures, barLength) {
  const length = measures.reduce((total, measure) => total + measure.length, 0);
  return Math.max(1, Math.round(length / barLength));
}

/** Lignes `P:` de la musique : `[{ first, name }]`. */
function listWrittenParts(abc, measures) {
  const headEnd = getHeadEnd(abc);
  const lines = [...abc.matchAll(PART_LINE)].filter(({ index }) => index >= headEnd);
  const written = lines
    .map(({ index, 1: name }) => ({
      first: measures.findIndex(({ contentStart }) => contentStart > index),
      name: name.trim() || "A",
    }))
    .filter(({ first }) => first >= 0);
  if (written.length && written[0].first > 0) written.unshift({ first: 0, name: "A" });
  return written.filter(({ first }, index) => written[index + 1]?.first !== first);
}

/** Récrit les lignes `P:`. `parts` : `[{ first, name }]`, numéros de mesures ; vide : aucune. */
export function writeParts(abc, parts) {
  const headEnd = getHeadEnd(abc);
  const cleaned = abc.slice(0, headEnd) + abc.slice(headEnd).replace(PART_LINES, "");
  const measures = readMeasures(cleaned);
  return [...parts]
    .sort((a, b) => b.first - a.first)
    .reduce((text, { first, name }) => insertPart(text, measures[first], name), cleaned);
}

function insertPart(abc, { start, opening }, name) {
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

// Noms
/** Remet les lettres dans l'ordre : A, A', B… Une variante garde la lettre d'avant. */
function nameInOrder(parts) {
  let letter = -1;
  return parts.map((part, index) => {
    if (index === 0 || !isVariation(part)) letter += 1;
    return { ...part, name: getLetter(letter) + (index > 0 && isVariation(part) ? "'" : "") };
  });
}
const isVariation = ({ name }) => name.endsWith("'");
export const isInOrder = (parts) =>
  nameInOrder(parts).every(({ name }, index) => name === parts[index].name);

/** Ajoute une partie ; les suivantes sont renommées, sauf si la personne a choisi ses noms. */
export function addPart(parts, first, name = "") {
  const added = [...parts, { first, name }].sort((a, b) => a.first - b.first);
  if (isInOrder(parts)) return nameInOrder(added);
  const names = new Set(parts.map((part) => part.name));
  const free = Array.from({ length: LETTERS }, (_, index) => getLetter(index));
  const newName = name || free.find((letter) => !names.has(letter));
  return added.map((part) => (part.first === first ? { ...part, name: newName } : part));
}
export function removePart(parts, first) {
  const kept = parts.filter((part) => part.first !== first);
  return isInOrder(parts) ? nameInOrder(kept) : kept;
}

// Reconnaissance automatique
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
export const getLetter = (index) => String.fromCharCode(65 + (index % LETTERS));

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

/** Débuts de parties écrits au milieu d'une ligne de musique. */
function listInsideStarts(abc) {
  const { parts, measures } = readParts(abc);
  const headEnd = getHeadEnd(abc);
  return parts
    .slice(1)
    .map(({ first }) => measures[first].start)
    .filter((start) => {
      const lineStart = Math.max(headEnd, abc.lastIndexOf("\n", start - 1) + 1);
      return abc.slice(lineStart, start).trim();
    });
}
export const hasPartInsideLine = (abc) => listInsideStarts(abc).length > 0;

/** Va à la ligne au début de chaque partie. Avec des paroles ou plusieurs voix : inchangé. */
export function startPartsOnNewLine(abc) {
  if (/^[Vw]:/m.test(abc)) return abc;
  return listInsideStarts(abc).reduceRight(
    (text, start) => `${text.slice(0, start).trimEnd()}\n${text.slice(start)}`,
    abc,
  );
}

/** Où aller à la ligne : à chaque partie, puis toutes les 4 mesures. */
export function listLineStarts(abc, barsPerLine) {
  const { parts, measures, barLength } = readParts(abc);
  return parts.flatMap(({ first, last: end }) => {
    const starts = [measures[first].start];
    const counted = measures
      .slice(first, end + 1)
      .filter((measure, index) => index > 0 || !isPickup(measures, first, barLength));
    counted.forEach((measure, index) => {
      const isAlone = index === counted.length - 1;
      if (index && index % barsPerLine === 0 && !isAlone) starts.push(measure.start);
    });
    return starts;
  });
}
