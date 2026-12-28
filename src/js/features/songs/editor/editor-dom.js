/** Zone d'écriture : la dessiner, la relire, et passer du texte à la page (et retour). */
import { transposeWord } from "../transposition.js";
import { getSongFormat, listAlignmentClasses, listFormatClasses } from "../formats.js";
import { appendSung, appendText } from "../lyrics-view.js";
import { joinLines, listLineStarts } from "../lyrics-model.js";
import { countChords, getPartTitle, normalizeText } from "../song-text.js";

const BLOCK = /^(DIV|P|LI|H\d)$/;

export function drawLines(area, { lyrics, model }, shift) {
  const lines = model.text.split("\n");
  const starts = listLineStarts(lines);
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const context = {
    model,
    isUnderlined: Boolean(lyrics.lst?.u),
    showChord: (chord) => transposeWord(chord, -shift.semitones, shift.spelling),
  };
  area.replaceChildren(
    ...lines.map((line, index) => {
      const element = document.createElement("div");
      const alignment = model.alignments[index];
      element.dataset.alignment = alignment || "";
      element.classList.add(
        ...listAlignmentClasses(alignment || lyrics.lst?.al, line.length, longest),
      );
      const isTitle = Boolean(getPartTitle(line));
      element.classList.toggle("is-part", isTitle);
      if (!line) element.append(document.createElement("br"));
      else if (isTitle) appendText(element, model, starts[index], starts[index] + line.length);
      else appendSung(element, context, starts[index], line);
      return element;
    }),
  );
  drawSongFormat(area, lyrics, model.text);
}

/** Réglages de toute la chanson. */
export function drawSongFormat(area, lyrics, text) {
  area.className = area.classList.contains("is-choosing-chords")
    ? "lyrics-area notr is-choosing-chords"
    : "lyrics-area notr";
  area.classList.add(...listFormatClasses(lyrics.lst), `ly-lh-${getSongFormat(lyrics).lh}`);
  area.classList.toggle("is-empty", !text);
}

/** L'accord a été tapé, coupé ou séparé de son mot : il faut redessiner. */
export function isOutOfDate(area, text) {
  const chords = [...area.querySelectorAll(".lyrics-chord")];
  return (
    chords.length !== countChords(text) || chords.some(({ textContent }) => /\s/.test(textContent))
  );
}

/** Relit la zone, où le navigateur ajoute ses propres balises. */
export function readArea(root) {
  const lines = [];
  const readChords = new Set();
  let line = null;

  const openLine = (alignment) => {
    line = { text: "", formats: [], alignment };
    lines.push(line);
  };
  const write = (text, format, alignment) => {
    if (!line) openLine(alignment);
    line.text += text;
    line.formats.push(...Array(text.length).fill(format));
  };

  function visit(node, format, alignment) {
    if (node.nodeType === Node.TEXT_NODE) {
      normalizeText(node.nodeValue)
        .split("\n")
        .forEach((text, index) => {
          if (index) openLine(alignment);
          write(text, format, alignment);
        });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === "BR") {
      if (!line) openLine(alignment);
      if (node.nextSibling) openLine(alignment);
      return;
    }
    visitElement(node, node.dataset.format ?? format, node.dataset.alignment ?? alignment);
  }

  function visitElement(element, format, alignment) {
    const { chord, position } = element.dataset;
    // Coupé en deux par le navigateur, un mot garde deux fois son accord : on n'en lit qu'un.
    if (chord !== undefined && !readChords.has(position)) {
      readChords.add(position);
      write(`[${chord}]`, "", alignment);
    }
    const visitChildren = () =>
      element.childNodes.forEach((child) => visit(child, format, alignment));
    if (!BLOCK.test(element.tagName)) {
      visitChildren();
      return;
    }
    line = null;
    const lineCount = lines.length;
    visitChildren();
    if (lines.length === lineCount) openLine(alignment);
    line = null;
  }

  root.childNodes.forEach((child) => visit(child, "", ""));
  if (!lines.length) openLine("");
  return joinLines(lines);
}

/** Position dans le texte d'un endroit de la page. */
export function toTextPosition(area, text, node, offset) {
  if (node === area) {
    if (offset >= area.childNodes.length) return text.length;
    const linesBefore = text.split("\n").slice(0, offset);
    const position = linesBefore.reduce((sum, line) => sum + line.length + 1, 0);
    return Math.min(position, text.length);
  }
  const range = document.createRange();
  range.setStart(area, 0);
  range.setEnd(node, offset);
  const before = document.createElement("div");
  before.append(range.cloneContents());
  return Math.min(readArea(before).text.length, text.length);
}

/** Endroit de la page d'une position dans le texte : `[nœud, décalage]`. */
export function toPagePosition(area, text, position) {
  let start = 0;
  for (const [index, line] of text.split("\n").entries()) {
    if (position <= start + line.length) {
      const element = area.children[index];
      return element ? findInLine(element, position - start) : [area, area.childNodes.length];
    }
    start += line.length + 1;
  }
  return [area, area.childNodes.length];
}

function findInLine(element, position) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const passedChords = new Set();
  let remaining = position;
  let lastNode = null;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const holder = node.parentNode.closest(".lyrics-chord");
    if (holder && !passedChords.has(holder)) {
      passedChords.add(holder);
      remaining = Math.max(0, remaining - holder.dataset.chord.length - 2);
    }
    const { length } = normalizeText(node.nodeValue);
    if (remaining <= length) return [node, remaining === length ? node.length : remaining];
    remaining -= length;
    lastNode = node;
  }
  return lastNode ? [lastNode, lastNode.length] : [element, 0];
}

/** Position dans le texte de l'endroit touché, ou `null`. */
export function findTouchedPosition(area, text, event) {
  const holder = event.target.closest?.(".lyrics-chord");
  if (holder) {
    const range = document.createRange();
    range.selectNodeContents(holder);
    return toTextPosition(area, text, range.endContainer, range.endOffset);
  }
  const { clientX, clientY } = event;
  const caret = document.caretPositionFromPoint?.(clientX, clientY);
  const range = caret ? null : document.caretRangeFromPoint?.(clientX, clientY);
  const node = caret ? caret.offsetNode : range?.startContainer;
  if (!node || !area.contains(node)) return null;
  return toTextPosition(area, text, node, caret ? caret.offset : range.startOffset);
}
