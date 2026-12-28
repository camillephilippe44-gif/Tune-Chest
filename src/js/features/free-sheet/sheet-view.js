/** Dessine une feuille, pour la lire ou pour l'écrire. */
import { setCssVariables, updateCssVariables } from "../../shared/dom.js";
import { createTracePath } from "../../shared/ink/pen.js";
import { getInstrumentName, isInstrument } from "../../bridges/chords.js";
import { createDiagram } from "../../bridges/diagrams.js";
import { areCellsSlanted, createSlantedCell, describeSplit } from "../../bridges/sheet.js";
import { createChordName } from "../../bridges/songs.js";
import { transposeChord } from "../../shared/music/chord-names.js";
import { listParts } from "./bars.js";
import {
  BARS,
  countLines,
  countRows,
  DIAGRAMS,
  getLabel,
  getOffset,
  INK,
  TEXT,
  TITLE,
} from "./elements.js";
import { render } from "./templates.js";

const SVG = "http://www.w3.org/2000/svg";
/** Un trait est écrit en millièmes de la largeur de son élément. */
export const INK_UNITS = 1000;
const USUAL_INSTRUMENT = "std";

const CREATORS = {
  [BARS]: createBars,
  [TITLE]: createText,
  [TEXT]: createText,
  [INK]: createInk,
  [DIAGRAMS]: createDiagrams,
};

/**
 * `selection` : `{ elementId, barIndex, part, row, diagramId }`, seulement si `isEditing`.
 * `semitones` : écart entre les accords entendus et ceux à jouer avec un capo ; `spelling` : bémols
 * ou dièses (js/shared/music/chord-names.js) ; `byElement` : les mêmes, pour chaque élément.
 */
export function createSheet({ e: elements = [] }, options = {}) {
  const sheet = document.createDocumentFragment();
  sheet.append(
    ...elements.map((element) =>
      createItem(element, { ...options, ...options.byElement?.[element.id] }),
    ),
  );
  return sheet;
}

function createItem(element, options) {
  const { isEditing, selection } = options;
  const isSelected = selection?.elementId === element.id;
  const { refs } = (CREATORS[element.k] || createText)(element, { ...options, isSelected });
  const { item, handle } = refs;
  item.dataset.element = element.id;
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

// Mesures
function createBars(element, options) {
  const { isEditing, isSelected, selection } = options;
  const template = render("bars");
  const { bars, handle, repeats } = template.refs;
  const offset = getOffset(element);
  bars.classList.toggle("is-diagonal", areCellsSlanted());

  if (offset) {
    const space = document.createElement("span");
    space.className = "free-offset";
    setCssVariables(space, { "--offset": offset });
    if (element.lb || isEditing) space.append(createLabel(element, 0));
    bars.append(space);
  } else handle.append(...createLabels(element, isEditing, isSelected && selection));

  bars.append(
    ...element.m.map((bar, index) => {
      const isChosen = isSelected && selection.barIndex === index;
      return createBar(bar, index, { ...options, part: isChosen ? selection.part || 0 : null });
    }),
  );
  if (element.rp > 1) repeats.textContent = `×${element.rp}`;
  return template;
}

function createLabels(element, isEditing, selection) {
  const rowCount = countRows(element);
  if (rowCount === 1) return element.lb ? [createLabel(element, 0)] : [];
  const selectedRow =
    selection && selection.barIndex == null ? Math.min(selection.row || 0, rowCount - 1) : null;
  return Array.from({ length: rowCount }, (_, row) => {
    const label = createLabel(element, row);
    label.classList.add("free-row-label");
    label.classList.toggle("on", row === selectedRow);
    return label;
  });
}

function createLabel(element, row) {
  const label = createName(getLabel(element, row));
  label.translate = false;
  return label;
}

/** `part` : place choisie dans la mesure, ou `null` si ce n'est pas la mesure choisie. */
function createBar(bar, index, { semitones = 0, spelling, part }) {
  const cell = document.createElement("div");
  cell.className = "grid-bar";
  cell.classList.toggle("is-selected", part != null);
  cell.dataset.bar = index;
  const parts = listParts(bar);
  if (areCellsSlanted()) {
    if (part != null && parts.length > 1) cell.append(createPartMark(bar, part));
    cell.append(createSlantedCell(bar, { semitones, spelling }));
    return cell;
  }
  cell.append(
    ...parts.map(({ chord, length }, position) => {
      const place = document.createElement("div");
      place.className = "bar-chord";
      place.classList.toggle("is-chosen", parts.length > 1 && position === part);
      setCssVariables(place, { "--beats": length });
      if (chord) {
        const name = transposeChord(chord, -semitones, spelling);
        place.append(createChordName(name));
      }
      return place;
    }),
  );
  return cell;
}

function createPartMark(bar, part) {
  const { areas } = describeSplit(bar);
  const [left, bottom, right, top] = areas[part] || areas[0];
  const mark = document.createElement("i");
  mark.className = "free-chosen-part";
  updateCssVariables(mark, {
    "--left": `${(left + 1) * 50}%`,
    "--top": `${(1 - top) * 50}%`,
    "--width": `${(right - left) * 50}%`,
    "--height": `${(top - bottom) * 50}%`,
  });
  return mark;
}
