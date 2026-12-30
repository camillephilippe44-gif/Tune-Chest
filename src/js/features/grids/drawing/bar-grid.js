/** Dessin d'une grille d'accords, mesure par mesure. */
import { updateCssVariables } from "../../../shared/dom.js";
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { parseChord } from "../../../bridges/chords.js";
import { createPartPill } from "../../../shared/part-pill/part-pill.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getBarsPerLine, hasRepeats, listIndexes } from "../model/blocks.js";
import { simplifyBar } from "../model/chord-name.js";
import { layOutGrid } from "../model/grid-layout.js";
import { settings } from "../settings.js";
import { render } from "../templates.js";
import { listParts } from "../../../shared/music/bar-places.js";
import { createPlaceMark } from "./chosen-place.js";
import { createChordLabel } from "./chord-label.js";
import { createDiagonalBar } from "./diagonal-bar.js";
import { createDiagramRow } from "./diagram-row.js";

/** Élargissement d'une mesure par accord en plus, selon le réglage. */
const WIDENING = [0, 0.1, 0.25, 0.45];
const MAX_COUNTED_CHORDS = 4;

/**
 * `isEditable` : toutes les mesures montrent ce qui y est écrit, même rien ; `selection` : numéros
 * des mesures choisies ; `places` : mesure en cours, `{ index, part }` ; `getBar(index)` : mesure
 * avec ses places vides ; `textSize` : en pixels ; `spelling` : bémols ou dièses
 * (js/shared/music/chord-names.js) ; `hasDiagrams` : diagrammes au-dessus de chaque mesure.
 */
export function createBarGrid(
  grid,
  {
    textSize,
    isEditable = false,
    selection = new Set(),
    spelling,
    places = null,
    getBar,
    hasDiagrams = false,
  } = {},
) {
  const element = document.createElement("div");
  element.className = "bar-grid";
  element.classList.toggle("is-diagonal", settings.isDiagonal);
  element.classList.toggle("has-diagrams", hasDiagrams);
  updateCssVariables(element, { "--text-size": `${textSize || settings.textSize}px` });

  const context = {
    grid,
    isEditable,
    selection,
    spelling,
    places,
    getBar,
    showsRepeats: hasRepeats(grid),
  };
  for (const { title, part, place, hasGap, rows } of layOutGrid(grid)) {
    const lines = rows.flatMap((row) => {
      const line = createRow(row, context);
      return hasDiagrams ? [createDiagrams(line, context), line] : [line];
    });
    if (part) element.append(createPart(part, { place, hasGap, rowCount: rows.length }, lines));
    else if (title) element.append(createTitle(title), ...lines);
    else element.append(...lines);
  }
  return element;
}

function createTitle(text) {
  const title = document.createElement("div");
  title.className = "grid-section notr";
  title.textContent = text;
  return title;
}

function createPart(name, { place, hasGap, rowCount }, lines) {
  const { part, label, rows } = render("part").refs;
  part.classList.toggle("has-gap", hasGap);
  label.title = `Partie ${name}`;
  label.append(createPartPill(name, rowCount));
  updateCssVariables(label, { "--place": place });
  rows.append(...lines);
  return part;
}

function createRow({ start, end, hasGap, repeat, repeatRows }, context) {
  const row = document.createElement("div");
  row.className = "grid-row";
  row.classList.toggle("has-gap", hasGap);
  row.append(...listIndexes(start, end).map((index) => createBar(index, context)));
  for (let missing = end; missing < start + getBarsPerLine(context.grid); missing++) {
    row.append(createBox("grid-bar is-missing"));
  }
  if (context.showsRepeats) {
    const cell = createBox("row-repeat");
    if (repeat) cell.textContent = `×${repeat}`;
    updateCssVariables(cell, { "--repeat-rows": repeatRows });
    row.append(cell);
  }
  return row;
}

function createDiagrams(row, { grid, isEditable, spelling }) {
  const getChords = (index) =>
    listShownChords(grid.m[index] || [], { isEditable }).map((chord) =>
      transposeChord(chord, -(grid.capo || 0), spelling),
    );
  return createDiagramRow(row, { grid, getChords });
}

function createBox(className) {
  const box = document.createElement("div");
  box.className = className;
  return box;
}

function createBar(index, { grid, isEditable, selection, spelling, places, getBar }) {
  const isWriting = places?.index === index;
  const written = getBar ? getBar(index) : grid.m[index];
  const partCount = isWriting ? listParts(written).length : 0;
  /** Mesure vide : on y tient l'accord d'avant. */
  const isHeld = !written.length && !isEditable && index > 0;
  const bar = createBox("grid-bar");
  bar.classList.toggle("is-editable", isEditable);
  bar.classList.toggle("is-selected", selection.has(index));
  bar.dataset.bar = index;

  const chords = listShownChords(written, { isHeld, isEditable });
  const parts = listParts(chords);
  const capo = grid.capo || 0;
  if (settings.isDiagonal) {
    if (partCount > 1) bar.append(createPlaceMark(written, places.part, grid.ts));
    bar.append(createDiagonalBar(chords, { meter: grid.ts, capo, isHeld, spelling }));
    return bar;
  }
  if (settings.widening && parts.length > 1) {
    const extraChords = Math.min(MAX_COUNTED_CHORDS, parts.length) - 1;
    const widening = (1 + WIDENING[settings.widening] * extraChords).toFixed(2);
    updateCssVariables(bar, { "--widening": widening });
    bar.dataset.widening = widening;
  }
  bar.append(
    ...parts.map(({ chord, length, index: beat }, part) => {
      const box = createBox("bar-chord");
      box.classList.toggle("is-held", isHeld);
      box.dataset.beat = beat;
      updateCssVariables(box, { "--beats": length });
      const isChosen = partCount > 1 && part === places.part;
      box.classList.toggle("is-chosen", isChosen);
      box.append(createChordLabel(transposeChord(chord, -capo, spelling)));
      return box;
    }),
  );
  return bar;
}

function listShownChords(written, { isHeld, isEditable }) {
  if (isHeld) return [SAME_CHORD];
  if (!written.length) return [""];
  return isEditable ? written : simplifyBar(written, settings.chordLevel, parseChord);
}
