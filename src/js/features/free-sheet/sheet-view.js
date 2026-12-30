/** Dessine une feuille, pour la lire ou pour l'écrire. */
import { setCssVariables } from "../../shared/dom.js";
import { createTracePath } from "../../shared/ink/pen.js";
import { getInstrumentName, isInstrument } from "../../bridges/chords.js";
import { createDiagram } from "../../bridges/diagrams.js";
import { createBars } from "./bars-view.js";
import { showElementColor } from "./element-color.js";
import { BARS, countLines, countRows, DIAGRAMS, INK, SCORE, TEXT, TITLE } from "./elements.js";
import { getEndMargins, getSideMargins, INK_UNITS } from "./ink-margins.js";
import { createScoreBlock } from "./score-block.js";
import { render } from "./templates.js";

const SVG = "http://www.w3.org/2000/svg";
const USUAL_INSTRUMENT = "std";

const CREATORS = {
  [BARS]: createBars,
  [TITLE]: createText,
  [TEXT]: createText,
  [INK]: createInk,
  [DIAGRAMS]: createDiagrams,
  [SCORE]: createScoreBlock,
};

/**
 * `selection` : `{ elementId, barIndex, part, row, diagramId }`, seulement si `isEditing`.
 * `semitones` : écart entre les accords entendus et ceux à jouer avec un capo ; `spelling` : bémols
 * ou dièses (js/shared/music/chord-names.js) ; `byElement` : les mêmes, pour chaque élément.
 */
export function createSheet({ e: elements = [] }, options = {}) {
  const sheet = document.createDocumentFragment();
  const items = elements.map((element) =>
    createItem(element, { ...options, ...options.byElement?.[element.id] }),
  );
  const { left, right } = getSideMargins(elements);
  if (left || right) {
    const margins = { "--ink-left": `${left}%`, "--ink-right": `${right}%` };
    for (const item of items) setCssVariables(item, margins);
  }
  const { top, bottom } = getEndMargins(elements);
  sheet.append(...createInkSpace(top), ...items, ...createInkSpace(bottom));
  return sheet;
}

/** Place des traits qui dépassent en haut ou en bas de la feuille. */
function createInkSpace(height) {
  if (!height) return [];
  const space = document.createElement("div");
  space.className = "free-ink-space";
  setCssVariables(space, { "--height": `${height}em` });
  return [space];
}

function createItem(element, options) {
  const { isEditing, selection } = options;
  const isSelected = selection?.elementId === element.id;
  const { refs } = (CREATORS[element.k] || createText)(element, { ...options, isSelected });
  const { item, handle } = refs;
  item.dataset.element = element.id;
  showElementColor(item, element);
  item.classList.toggle("is-selected", isSelected && selection.barIndex == null);
  if (isEditing) replaceHandle(handle);
  if (element.ink?.length) item.append(createTraceLayer(element));
  return item;
}

function replaceHandle(handle) {
  const button = render("handle").refs.handle;
  button.append(...handle.childNodes);
  handle.replaceWith(button);
}

// Titres et textes
function createText(element, { isEditing }) {
  const isTitle = element.k === TITLE;
  if (!isEditing) {
    const text = render("written-text");
    text.refs.item.classList.add(isTitle ? "is-title" : "is-text");
    text.refs.text.textContent = element.tx || "";
    return text;
  }
  const field = render(isTitle ? "title-input" : "text-input");
  field.refs.text.value = element.tx || "";
  if (!isTitle) field.refs.text.rows = countLines(element.tx);
  return field;
}

// Écriture au stylet
function createInk() {
  return render("ink");
}

export function createTraceLayer(element) {
  const layer = document.createElementNS(SVG, "svg");
  layer.setAttribute("class", "free-traces");
  layer.setAttribute("viewBox", `0 0 ${INK_UNITS} ${INK_UNITS}`);
  layer.setAttribute("preserveAspectRatio", "none");
  layer.setAttribute("aria-hidden", "true");
  setCssVariables(layer, { "--rows": countRows(element) });
  layer.append(...(element.ink || []).map(createSheetTrace));
  return layer;
}

/** `h` : hauteur d'une ligne quand le trait a été écrit ; le trait s'étire avec elle. */
export function createSheetTrace(trace) {
  const path = createTracePath(trace);
  const stretch = (INK_UNITS / (trace.h || INK_UNITS)).toFixed(4);
  path.setAttribute("transform", `scale(1 ${stretch})`);
  return path;
}

// Diagrammes
function createDiagrams({ d: diagrams = [] }, { isEditing, isSelected, selection }) {
  const template = render("diagrams");
  const { refs } = template;
  if (diagrams.length) refs.empty.remove();
  refs.instruments.before(...diagrams.map(createEntry));
  const instruments = [...new Set(diagrams.map(({ t: instrument }) => instrument))];
  if (instruments.some((instrument) => instrument !== USUAL_INSTRUMENT)) {
    const names = instruments.map((id) => (isInstrument(id) ? getInstrumentName(id) : ""));
    refs.instruments.textContent = names.join(" · ");
  } else refs.instruments.remove();
  return template;

  function createEntry(diagram) {
    const entry = document.createElement(isEditing ? "button" : "span");
    entry.append(createDiagram(diagram) || createName(diagram.n));
    if (!isEditing) return entry;
    entry.dataset.diagram = diagram.id;
    entry.ariaLabel = diagram.n;
    entry.classList.toggle("on", isSelected && selection.diagramId === diagram.id);
    return entry;
  }
}

function createName(name) {
  const element = document.createElement("b");
  element.textContent = name;
  return element;
}
