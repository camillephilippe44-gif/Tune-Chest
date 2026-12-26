/**
 * Accolades posées à la main, à gauche de la partition d'une carte. Elles occupent une marge, hors du
 * dessin : les annotations au stylet, posées sur le dessin, restent sur leurs notes.
 */
import { keepFirstVoice, readBraces } from "../abc/parts.js";
import { drawPartBraces } from "./part-braces.js";

const HAS_PARTS = "has-part-braces";
/** Largeur de la marge, la même que dans part-braces.css. */
const MARGIN = 23;

/** Garde les accolades à leur place quand la partition s'affiche ou change de taille. */
export function showCardParts(element, visual, abc) {
  if (!visual) return;
  const { braces: parts, measures } = readBraces(keepFirstVoice(abc));
  if (!parts.length) return;
  const score = { parts, measures };
  const notes = readNotes(visual, abc);
  if (!notes.length) return;
  element.classList.add(HAS_PARTS);
  const observer = new ResizeObserver(() => {
    const svg = element.querySelector("svg:not(.ink-layer)");
    if (!element.isConnected || !svg) observer.disconnect();
    else if (svg.getBoundingClientRect().width) draw(svg, score, notes);
  });
  observer.observe(element);
}

function draw(svg, score, notes) {
  drawPartBraces(svg, score, notes, { isSmall: true, margin: MARGIN });
}

/** Notes de la première voix, sans la tablature. */
function readNotes({ lines = [] }, abc) {
  return lines
    .flatMap(({ staff = [] }) => staff.filter(({ clef }) => clef?.type !== "TAB").slice(0, 1))
    .flatMap(({ voices = [] }) => voices[0] || [])
    .filter(({ el_type: type, startChar }) => type === "note" && startChar != null)
    .map(({ startChar: start, endChar, abselem }) => {
      const [space] = /^\s*/.exec(abc.slice(start, endChar));
      return { start, textStart: start + space.length, shapes: abselem?.elemset || [] };
    });
}
