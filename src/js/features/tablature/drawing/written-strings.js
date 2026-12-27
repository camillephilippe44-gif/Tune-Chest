/** Déplace un chiffre sur la corde écrite dans la partition ; abcjs prend toujours la plus aiguë. */
import { findString, hasStringMark, readStringMark, STRINGS } from "../../../shared/abc/strings.js";
import { getStringInstrument } from "../choice.js";
import { setHeight } from "./height.js";

/** Écart entre deux cordes, fixé par abcjs. */
const STRING_GAP = 11.625;
/** Place sous un chiffre écrit sur la dernière corde. */
const BOTTOM_MARGIN = 5;

export function moveToWrittenStrings(visual, abc) {
  const strings = STRINGS[getStringInstrument()];
  if (!strings || !visual || !hasStringMark(abc)) return;
  for (const element of listTabNotes(visual)) {
    const openString = readStringMark(abc.slice(element.startChar, element.endChar));
    if (openString == null || element.notes.length !== 1) continue;
    const [{ num: fret, str: string }] = element.notes;
    const midi = strings[string] + fret;
    const chosen = findString(strings, midi, openString);
    if (!Number.isFinite(midi) || chosen === string) continue;
    moveNumber(element.abselem, midi - strings[chosen], chosen - string);
  }
}

const listTabNotes = ({ lines = [] }) =>
  lines
    .flatMap(({ staff = [] }) => staff)
    .filter(({ clef }) => clef?.type === "TAB")
    .flatMap(({ voices = [] }) => voices.flat())
    .filter(({ el_type: type, abselem }) => type === "note" && abselem?.elemset?.[0]);

/** Les petites notes sont écrites avant le chiffre de la note. */
function moveNumber({ elemset: [shape] }, fret, stringCount) {
  const texts = shape.matches("text") ? [shape] : [...shape.querySelectorAll("text")];
  const text = texts[texts.length - 1];
  if (!text) return;
  const label = text.querySelector("tspan") || text;
  label.textContent = fret;
  const y = Number(text.getAttribute("y")) + stringCount * STRING_GAP;
  text.setAttribute("y", y);
  makeRoom(shape.ownerSVGElement, y + BOTTOM_MARGIN);
}

/** abcjs arrête le dessin au dernier chiffre qu'il a placé lui-même. */
function makeRoom(drawing, bottom) {
  const view = drawing?.viewBox?.baseVal;
  if (view?.height && view.y + view.height < bottom) setHeight(drawing, bottom);
}
