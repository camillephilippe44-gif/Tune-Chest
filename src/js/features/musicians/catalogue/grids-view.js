/** Grilles d'accords d'un musicien, par rythme. */
import { setCssVariables } from "../../../shared/dom.js";
import { compareRhythms, displayTitle, getGrids, normalizeTitle } from "../../../bridges/common.js";
import { describeMusician } from "../../../bridges/messages.js";
import { createGridOrigin, isFilledGrid, openGridOf } from "../../../bridges/musicians.js";
import { createGrid } from "../../../bridges/sets.js";
import { getRhythmColor, hasGrid } from "../../../bridges/tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { importGrids } from "../importing/import-grids.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { createNote, render } from "../templates.js";
import { UNKNOWN } from "./filters.js";
import { findKnownTune } from "./own-tunes.js";
import { createSearchField, matchesSearch } from "./search-field.js";
import { createEmptyList, matchesShared } from "./shared-buttons.js";

const GRID_FONT_SIZE = 15;

export function showGrids(container, context) {
  const tunes = context.catalogue.tunes.filter(hasGrid);
  if (!tunes.length) {
    container.append(createNote("Ce musicien n’a pas encore partagé de grille."));
    return;
  }
  const list = document.createElement("div");
  const drawList = () => list.replaceChildren(...createGroups(tunes, { ...context, drawList }));
  container.append(createSearchField("Rechercher un titre…", drawList), list);
  drawList();
}

function createGroups(tunes, context) {
  const byRhythm = new Map();
  for (const tune of tunes) {
    if (!matchesShared(tune, context.isKnown) || !matchesSearch([tune.title])) continue;
    const rhythm = tune.rhythm || UNKNOWN;
    byRhythm.set(rhythm, [...(byRhythm.get(rhythm) || []), tune]);
  }
  if (!byRhythm.size) return [createEmptyList("Aucune grille ne correspond.", context.showAll)];
  return [...byRhythm.keys()].sort(compareRhythms).flatMap((rhythm) => {
    const group = byRhythm.get(rhythm).sort(compareTitles);
    return [
      createHeading(rhythm, group.length),
      ...group.map((tune) => createCard(tune, rhythm, context)),
    ];
  });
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
  if (context.isKnown(tune)) refs.add.remove();
  else refs.owned.remove();
  refs.add.addEventListener("click", (event) => {
    event.stopPropagation();
    importGrid(tune, knownTune, context);
  });
  refs.arrow.textContent = isOpen ? "▾" : "▸";
  refs.header.addEventListener("click", () => {
    visit.openTuneId = isOpen ? null : tune.id;
    context.drawList();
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

function createActions(tune, knownTune, context) {
  const { content, refs } = render("grid-actions");
  (knownTune ? refs.importTune : refs.importGrid).remove();
  refs.show.addEventListener("click", () => openGridOf(tune));
  for (const button of [refs.importGrid, refs.importTune]) {
    button.addEventListener("click", () => importGrid(tune, knownTune, context));
  }
  return content;
}

/** Sur mon morceau si je l'ai ; sinon, avec le morceau. */
function importGrid(tune, knownTune, { musician, redraw }) {
  const owner = describeMusician(musician.user_id, musician.pseudo);
  if (knownTune) importGrids(tune, { owner, onDone: redraw });
  else importTunes([tune], [], owner);
}
