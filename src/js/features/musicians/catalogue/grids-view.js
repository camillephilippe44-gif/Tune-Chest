/** Grilles d'accords d'un musicien, par rythme. */
import { setCssVariables } from "../../../shared/dom.js";
import { compareRhythms, displayTitle, getGrids, normalizeTitle } from "../../../shared/legacy.js";
import { describeMusician } from "../../../shared/legacy-messages.js";
import { createGridOrigin, isFilledGrid, openGridOf } from "../../../shared/legacy-musicians.js";
import { createGrid } from "../../../shared/legacy-sets.js";
import { getRhythmColor, hasGrid } from "../../../shared/legacy-tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { importGrids } from "../importing/import-grids.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { createNote, render } from "../templates.js";
import { UNKNOWN } from "./filters.js";
import { findKnownTune } from "./own-tunes.js";

const GRID_FONT_SIZE = 15;

export function showGrids(container, context) {
  const byRhythm = new Map();
  for (const tune of context.catalogue.tunes.filter(hasGrid)) {
    const rhythm = tune.rhythm || UNKNOWN;
    byRhythm.set(rhythm, [...(byRhythm.get(rhythm) || []), tune]);
  }
  if (!byRhythm.size) {
    container.append(createNote("Ce musicien n’a pas encore partagé de grille."));
    return;
  }
  for (const rhythm of [...byRhythm.keys()].sort(compareRhythms)) {
    const tunes = byRhythm.get(rhythm).sort(compareTitles);
    container.append(createHeading(rhythm, tunes.length));
    container.append(...tunes.map((tune) => createCard(tune, rhythm, context)));
  }
}

const compareTitles = (a, b) => normalizeTitle(a.title).localeCompare(normalizeTitle(b.title));

function createHeading(rhythm, count) {
  const { heading } = render("grids-heading").refs;
  const name = rhythm === UNKNOWN ? "Rythme non précisé" : rhythm;
  heading.textContent = `${name} · ${count}`;
  setCssVariables(heading, { "--rc": getRhythmColor(rhythm) });
  return heading;
}

function createCard(tune, rhythm, context) {
  const { card, ...refs } = render("musician-grid").refs;
  const grids = getGrids(tune).filter(isFilledGrid);
  const knownTune = findKnownTune(context.ownTunes, tune);
  const isOpen = visit.openTuneId === tune.id;
  setCssVariables(card, { "--rc": getRhythmColor(rhythm) });
  refs.title.textContent = displayTitle(tune.title);
  refs.key.textContent = getKeyLabel(tune);
  refs.count.textContent = `${grids.length} grilles`;
  if (grids.length < 2) refs.count.remove();
  refs.origins.replaceWith(...grids.map(createGridOrigin).filter(Boolean));
  if (!knownTune) refs.owned.remove();
  refs.arrow.textContent = isOpen ? "▾" : "▸";
  refs.header.addEventListener("click", () => {
    visit.openTuneId = isOpen ? null : tune.id;
    context.redraw();
  });
  if (isOpen) {
    card.append(...grids.map((grid, index) => createGridBlock(grid, index, grids.length)));
    card.append(createActions(tune, knownTune, context));
  }
  return card;
}

function createGridBlock(grid, index, count) {
  const { block, caption } = render("grid-block").refs;
  const { capo } = grid;
  if (count > 1) caption.textContent = `Grille ${index + 1}${capo ? ` · capo ${capo}` : ""}`;
  else if (capo) caption.textContent = `Capo ${capo}`;
  else caption.remove();
  block.append(createGrid(grid, GRID_FONT_SIZE));
  return block;
}

function createActions(tune, knownTune, { musician, redraw }) {
  const { content, refs } = render("grid-actions");
  const owner = describeMusician(musician.user_id, musician.pseudo);
  (knownTune ? refs.importTune : refs.importGrid).remove();
  refs.show.addEventListener("click", () => openGridOf(tune));
  refs.importGrid.addEventListener("click", () => importGrids(tune, { owner, onDone: redraw }));
  refs.importTune.addEventListener("click", () => importTunes([tune], [], owner));
  return content;
}
