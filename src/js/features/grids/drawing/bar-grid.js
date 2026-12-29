/** Dessin d'une grille d'accords, mesure par mesure. */
import { updateCssVariables } from "../../../shared/dom.js";
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import { parseChord } from "../../../bridges/chords.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getBarsPerLine, hasRepeats, listIndexes } from "../model/blocks.js";
import { simplifyBar } from "../model/chord-name.js";
import { layOutGrid } from "../model/grid-layout.js";
import { settings } from "../settings.js";
import { render } from "../templates.js";
import { getPartAt, listParts } from "../../../shared/music/bar-places.js";
import { createPlaceMark } from "./chosen-place.js";
import { createChordLabel } from "./chord-label.js";
import { createDiagonalBar } from "./diagonal-bar.js";

/** Élargissement d'une mesure par accord en plus, selon le réglage. */
const WIDENING = [0, 0.1, 0.25, 0.45];
const MAX_COUNTED_CHORDS = 4;
/** Au-delà, le nom d'une partie s'écrit à la verticale. */
const LONGEST_FLAT_LABEL = 3;

/**
 * `isEditable` : toutes les mesures montrent ce qui y est écrit, même rien ; `selection` : numéros
 * des mesures choisies ; `places` : mesure en cours, `{ index, part }` ; `getBar(index)` : mesure
 * avec ses places vides ; `textSize` : en pixels ; `spelling` : bémols ou dièses
 * (js/shared/music/chord-names.js).
 */
export function createBarGrid(
  grid,
  { textSize, isEditable = false, selection = new Set(), spelling, places = null, getBar } = {},
) {
  const element = document.createElement("div");
  element.className = "bar-grid";
  element.classList.toggle("is-diagonal", settings.isDiagonal);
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
    const lines = rows.map((row) => createRow(row, context));
    if (part) element.append(createPart(part, { place, hasGap }, lines));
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

function createPart(name, { place, hasGap }, lines) {
  const { part, label, text, rows } = render("part").refs;
  part.classList.toggle("has-gap", hasGap);
  const { length } = [...name];
  label.classList.toggle("is-long", length > LONGEST_FLAT_LABEL);
  label.classList.toggle("is-medium", length === LONGEST_FLAT_LABEL);
  label.title = `Partie ${name}`;
  text.textContent = name;
  updateCssVariables(label, { "--place": place });
  rows.append(...lines);
  return part;
}

function createRow({ start, end, hasGap, repeat }, context) {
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
    row.append(cell);
  }
  return row;
}

function createBox(className) {
  const box = document.createElement("div");
  box.className = className;
  return box;
}

function createBar(index, { grid, isEditable, selection, spelling, places, getBar }) {
  const isWriting = places?.index === index;
  const written = getBar ? getBar(index) : grid.m[index];
  const parts = isWriting ? listParts(written) : [];
  /** Mesure vide : on y tient l'accord d'avant. */
  const isHeld = !written.length && !isEditable && index > 0;
  const bar = createBox("grid-bar");
  bar.classList.toggle("is-editable", isEditable);
  bar.classList.toggle("is-selected", selection.has(index));
  bar.dataset.bar = index;

  const chords = listShownChords(written, { isHeld, isEditable });
  const capo = grid.capo || 0;
  if (settings.isDiagonal) {
    if (parts.length > 1) bar.append(createPlaceMark(written, places.part, grid.ts));
    bar.append(createDiagonalBar(chords, { meter: grid.ts, capo, isHeld, spelling }));
    return bar;
  }
  if (settings.widening && chords.length > 1) {
    const extraChords = Math.min(MAX_COUNTED_CHORDS, chords.length) - 1;
    const widening = (1 + WIDENING[settings.widening] * extraChords).toFixed(2);
    updateCssVariables(bar, { "--widening": widening });
  }
  bar.append(
    ...chords.map((chord, beat) => {
      const box = createBox("bar-chord");
      box.classList.toggle("is-held", isHeld);
      const isChosen = parts.length > 1 && getPartAt(written, beat) === places.part;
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
