/** Stylet : couleur, épaisseur et gomme, avec la barre d'outils commune à tous les écrans. */
import { loadTemplates, setCssVariables } from "../dom.js";
import { createColorPicker, getOwnColor } from "../own-color/own-color.js";
import { readSetting, writeSetting } from "../storage.js";
import { INK_COLORS, isPenKnown, rememberPen } from "./known-pen.js";
import { drawTraceOutline } from "./trace-outline.js";
import html from "./ink.html";

const render = loadTemplates(html);
/** Couleur et épaisseur, gardées pour les chansons et les grilles libres. */
const KEY = "sessioncat_zink";
const SVG = "http://www.w3.org/2000/svg";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
/** Noir du papier : écrit avec la couleur du texte, pour rester lisible sur fond noir. */
const PAPER_BLACK = "#2a2118";
const TEXT_COLOR = "t";

/** `{ color, width, isErasing }` : les deux premiers sont gardés d'une fois sur l'autre. */
export function createPen() {
  const { c: color = INK_COLORS[0], w: width = 2.4 } = readSetting(KEY, {});
  return { color, width, isErasing: false };
}

/** Couleurs, épaisseurs et gomme. `onChange` redessine la barre. */
export function createPenTools(pen, onChange) {
  const { content, refs } = render("pen-tools");
  const choose = (change) => {
    Object.assign(pen, change, { isErasing: false });
    writeSetting(KEY, { c: pen.color, w: pen.width });
    onChange();
  };
  refs.eraser.classList.toggle("p", pen.isErasing);
  refs.eraser.addEventListener("click", () => {
    pen.isErasing = !pen.isErasing;
    onChange();
  });
  const own = isPreset(pen.color) ? getOwnColor() : pen.color;
  refs.colors.replaceWith(
    ...[...INK_COLORS, ...(own ? [own] : [])].map(createColorButton),
    createColorPicker((color) => choose({ color })),
  );
  refs.width.value = pen.width;
  showSample();
  refs.width.addEventListener("input", () => {
    pen.width = Number(refs.width.value);
    showSample();
  });
  refs.width.addEventListener("change", () => choose({}));
  for (const button of content.querySelectorAll("[data-width]")) {
    const width = Number(button.dataset.width);
    button.classList.toggle("p", pen.width === width);
    button.addEventListener("click", () => choose({ width }));
  }
  return content;

  function showSample() {
    refs.sample.setAttribute("stroke-width", pen.width);
  }

  function createColorButton(inkColor) {
    const color = inkColor === PAPER_BLACK ? TEXT_COLOR : inkColor;
    const button = render("pen-color").refs.color;
    setCssVariables(button, { "--c": color === TEXT_COLOR ? "var(--fg)" : color });
    button.classList.toggle("on", !pen.isErasing && pen.color === color);
    button.addEventListener("click", () => choose({ color }));
    return button;
  }
}

const isPreset = (color) => color === TEXT_COLOR || INK_COLORS.includes(color);

/** Un trait `{ id (facultatif), c: couleur, w: épaisseur, p: points }`, en dessin SVG. */
export function createTracePath(trace) {
  const path = document.createElementNS(SVG, "path");
  if (trace.id) path.dataset.trace = trace.id;
  path.setAttribute("fill", HEX_COLOR.test(trace.c) ? trace.c : "currentColor");
  redrawTrace(path, trace);
  return path;
}

export const redrawTrace = (path, trace) => path.setAttribute("d", drawTraceOutline(trace));

/** Étapes d'un mouvement : le stylet en envoie plusieurs d'un coup. */
export function listMoves(event) {
  const moves = event.getCoalescedEvents?.() || [];
  return moves.length ? moves : [event];
}

/** Dès qu'un stylet a servi, le doigt fait défiler la page. Vrai la toute première fois. */
export function notePen({ pointerType }) {
  if (pointerType !== "pen" || isPenKnown()) return false;
  rememberPen();
  return true;
}
export const isScrollingFinger = ({ pointerType }) => pointerType === "touch" && isPenKnown();
