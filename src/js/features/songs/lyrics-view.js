/** Paroles d'une chanson à l'écran, les mêmes partout : accords au-dessus des mots, traits. */
import { updateCssVariables } from "../../shared/dom.js";
import { isOwnColor } from "../../shared/own-color/own-color.js";
import {
  getSongFormat,
  JUSTIFIED,
  LEFT,
  listAlignmentClasses,
  listFormatClasses,
} from "./formats.js";
import { evenOutLetters } from "./even-letters.js";
import { listLineStarts, listRanges, readLyrics, storeChordsInText } from "./lyrics-model.js";
import { getShownLyrics } from "./lyrics-versions.js";
import { getLineMark, getPartTitle, isChordLine, listWords, removeChords } from "./song-text.js";
import { createTraceLayer, groupTraces } from "./traces.js";
import { toShown, transposeWord } from "./transposition.js";

/** Un accord sans mot occupe quand même sa place. */
const EMPTY_WORD = "\u200b";
const NO_SHIFT = { semitones: 0, spelling: null };

/** Celles que j'ai choisies, si la chanson en a plusieurs. */
export function createLyrics(
  song,
  { shift = NO_SHIFT, areChordsHidden = false, hasLargeStarts = false } = {},
) {
  const lyricsShown = getShownLyrics(song);
  const written = storeChordsInText(readLyrics(lyricsShown));
  const { model, songFormat: lst } = evenOutLetters(written, lyricsShown.lst);
  const songFormat = getSongFormat({ lst });
  const lines = model.text.split("\n");
  const context = {
    model,
    shift,
    areChordsHidden,
    alignment: songFormat.al,
    isUnderlined: Boolean(songFormat.u),
    longest: findLongest(lines),
    traces: groupTraces(lyricsShown.lnk, lines),
  };
  const starts = listLineStarts(lines);
  const elements = lines.map((line, index) => createLine(context, line, index, starts[index]));
  const lyrics = createElement("div", ["lyrics", "notr", `ly-lh-${songFormat.lh}`]);
  applyFormat(lyrics, lst);
  lyrics.classList.toggle("has-large-starts", hasLargeStarts);
  lyrics.classList.toggle("ly-fit", isAllJustified(context, lines));
  lyrics.append(...elements.filter(Boolean));
  markVerseStarts(lyrics);
  return lyrics;
}

/**
 * Première ligne chantée après un titre de partie ou une ligne vide. Aucune si toutes le sont : le
 * texte a une ligne vide entre chaque vers.
 */
function markVerseStarts(lyrics) {
  let isStart = true;
  let hasOtherLines = false;
  for (const { classList } of lyrics.children) {
    if (classList.contains("lyrics-line")) {
      classList.toggle("is-verse-start", isStart);
      hasOtherLines ||= !isStart;
      isStart = false;
    } else if (!classList.contains("lyrics-chords")) isStart = true;
  }
  if (hasOtherLines) return;
  for (const { classList } of lyrics.children) classList.remove("is-verse-start");
}

const findLongest = (lines) =>
  Math.max(
    1,
    ...lines.filter((line) => !/^\s*##/.test(line)).map((line) => removeChords(line).length),
  );

const getAlignment = ({ model, alignment }, index) => model.alignments[index] || alignment;

/** Texte entièrement justifié : le bloc prend la largeur de sa plus longue ligne. */
function isAllJustified(context, lines) {
  const alignments = lines
    .map((line, index) => (isSung(line) ? getAlignment(context, index) : null))
    .filter((alignment) => alignment && alignment !== LEFT);
  return alignments.length > 0 && alignments.every((alignment) => alignment === JUSTIFIED);
}

const isSeparateChordLine = (line) => isChordLine(line) && !line.includes("[");
const isSung = (line) => Boolean(line.trim()) && !getPartTitle(line) && !isSeparateChordLine(line);

function createLine(context, line, index, start) {
  if (!line.trim()) return createElement("div", ["lyrics-gap"]);
  const alignment = getAlignment(context, index);
  const simpleAlignment = listAlignmentClasses(alignment === JUSTIFIED ? LEFT : alignment);
  const title = getPartTitle(line);
  if (title) {
    const element = createElement("div", ["lyrics-part", ...simpleAlignment]);
    const titleStart = start + line.indexOf(title);
    appendText(element, context.model, titleStart, titleStart + title.length);
    return element;
  }
  if (isSeparateChordLine(line)) {
    if (context.areChordsHidden) return null;
    const element = createElement("div", ["lyrics-chords", ...simpleAlignment]);
    element.textContent = toShown(line, context.shift);
    return element;
  }
  return createSungLine(context, line, index, start, alignment);
}

function createSungLine(context, line, index, start, alignment) {
  const mark = getLineMark(line);
  const traces = context.traces.get(index);
  if (context.areChordsHidden && !mark && !traces) return null;
  const classes = listAlignmentClasses(alignment, mark.length, context.longest);
  const element = createElement("div", ["lyrics-line", ...classes]);
  element.dataset.line = index;
  const showChord = (chord) =>
    context.areChordsHidden
      ? null
      : transposeWord(chord, -context.shift.semitones, context.shift.spelling);
  let written = 0;
  listWords(line).forEach((word, wordIndex) => {
    appendText(element, context.model, start + written, start + word.start);
    const holder = createElement("span", ["lyrics-word"]);
    holder.classList.toggle("has-inner-chord", /.\[/.test(word.text));
    holder.dataset.word = wordIndex;
    appendSung(holder, { ...context, showChord }, start + word.start, word.text);
    if (traces?.has(wordIndex)) holder.append(createTraceLayer(traces.get(wordIndex)));
    element.append(holder);
    written = word.start + word.text.length;
  });
  appendText(element, context.model, start + written, start + line.length);
  return element;
}

/**
 * Ajoute des paroles, chaque accord au-dessus de ce qui le suit. `showChord` rend l'accord à
 * afficher, ou `null` pour ne montrer que les paroles.
 */
export function appendSung(parent, { model, isUnderlined, showChord }, start, text) {
  let written = 0;
  for (const match of text.matchAll(/\[([^[\]]+)\]([^\s[]*)/g)) {
    const [, chord, word] = match;
    appendText(parent, model, start + written, start + match.index);
    const wordStart = start + match.index + chord.length + 2;
    const shown = showChord(chord);
    const holder = shown === null ? parent : createChordHolder(chord, shown, start + match.index);
    if (word) {
      // Le soulignement ne passe pas dans un bloc « inline-block » : il est répété sur le mot.
      const target = isUnderlined ? document.createElement("u") : holder;
      appendText(target, model, wordStart, wordStart + word.length);
      if (target !== holder) holder.append(target);
    } else if (holder !== parent) holder.append(EMPTY_WORD);
    if (holder !== parent) parent.append(holder);
    written = match.index + match[0].length;
  }
  appendText(parent, model, start + written, start + text.length);
}

function createChordHolder(chord, shown, position) {
  const holder = createElement("span", ["lyrics-chord"]);
  holder.dataset.chord = chord;
  holder.dataset.shown = shown;
  holder.dataset.position = position;
  return holder;
}

export function appendText(parent, { text, formats }, start, end) {
  for (const range of listRanges(formats, start, end)) {
    const part = text.slice(range.start, range.end);
    if (!range.format) {
      parent.append(part);
      continue;
    }
    const element = document.createElement("span");
    applyFormat(element, JSON.parse(range.format));
    element.dataset.format = range.format;
    element.textContent = part;
    parent.append(element);
  }
}

/** Police, taille, couleur… d'un groupe de lettres, ou de toute la chanson. */
export function applyFormat(element, format) {
  element.classList.add(...listFormatClasses(format));
  updateCssVariables(element, { "--own-color": isOwnColor(format?.c) ? format.c : "" });
}

function createElement(tag, classes) {
  const element = document.createElement(tag);
  element.classList.add(...classes);
  return element;
}

/** Vrai si les paroles sont surtout centrées. */
export function isMostlyCentered(song) {
  const lines = [...createLyrics(song).querySelectorAll(".lyrics-line")];
  const centered = lines.filter((line) => line.classList.contains("ly-al-c")).length;
  return centered > 0 && centered * 2 >= lines.length;
}
