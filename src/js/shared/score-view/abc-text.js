/** Texte ABC d'une partition, où chaque note peut être touchée comme sur la portée. */
import { ensureTiming, listShapes } from "./abcjs-timing.js";
import { render } from "./templates.js";

const SHOWN_FIELDS = /^(M|L|K|Q):/;

export function createAbcText(visual, abc) {
  const { content, refs } = render("abc");
  const view = content.firstElementChild;
  const { header, musicStart } = splitHeader(abc);
  if (header) refs.header.textContent = header;
  else refs.header.remove();
  view.append(...createNotes(visual, abc, musicStart));
  view.addEventListener("click", (event) => {
    const note = event.target.closest?.("[data-s]");
    if (note) clickOnStaff(visual, Number(note.dataset.s), event);
  });
  return view;
}

function splitHeader(abc) {
  const keyLine = Math.max(0, abc.search(/^K:.*$/m));
  const lineEnd = abc.indexOf("\n", keyLine);
  const musicStart = lineEnd < 0 ? abc.length : lineEnd + 1;
  const fields = abc
    .slice(0, musicStart)
    .split("\n")
    .filter((line) => SHOWN_FIELDS.test(line));
  return { header: fields.join("  "), musicStart };
}

/** Suite de textes et de notes ; les lignes vides et les espaces de fin de ligne sont retirés. */
function createNotes(visual, abc, musicStart) {
  const pieces = [];
  let position = musicStart;
  for (const [start, end] of listNotePositions(visual)) {
    if (start < position) continue;
    pieces.push({ text: abc.slice(position, start) }, { text: abc.slice(start, end), start });
    position = end;
  }
  pieces.push({ text: abc.slice(position) });
  return removeEmptyLines(pieces).map(({ text, start }) => {
    if (start === undefined) return document.createTextNode(text);
    const note = document.createElement("span");
    note.dataset.s = start;
    note.textContent = text;
    return note;
  });
}

function removeEmptyLines(pieces) {
  let lineIsEmpty = true;
  const kept = pieces.map(({ text, start }) => {
    let cleaned = text.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n");
    if (lineIsEmpty) cleaned = cleaned.replace(/^\n+/, "");
    if (cleaned) lineIsEmpty = cleaned.endsWith("\n");
    return { text: cleaned, start };
  });
  const lastPiece = kept[kept.length - 1];
  lastPiece.text = lastPiece.text.replace(/\s+$/, "");
  return kept;
}

/** `[début, fin]` de chaque note dans le texte, silences et tablature à part. */
function listNotePositions({ lines = [] }) {
  return lines
    .flatMap(({ staff = [] }) => staff)
    .filter(({ clef }) => clef?.type !== "TAB")
    .flatMap(({ voices = [] }) => voices.flat())
    .filter(({ el_type: type, startChar, rest }) => type === "note" && startChar != null && !rest)
    .map(({ startChar, endChar }) => [startChar, endChar])
    .sort((a, b) => a[0] - b[0]);
}

/** Toucher une note du texte revient à toucher la même note sur la portée. */
function clickOnStaff(visual, start, event) {
  ensureTiming(visual);
  const moment = (visual.noteTimings || []).find(
    ({ type, startCharArray }) => type === "event" && startCharArray?.includes(start),
  );
  const shape = moment && listShapes(moment)[0];
  if (!shape) return;
  event.stopPropagation();
  const { clientX, clientY } = event;
  shape.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, clientX, clientY }),
  );
}
