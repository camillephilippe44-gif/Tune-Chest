/** Onglet « Grilles » : les morceaux qui ont une grille. */
import { addOptions } from "../../../shared/dom.js";
import {
  compareRhythms,
  displayTitle,
  findTune,
  getSets,
  getTunes,
  normalizeTitle,
  notify,
  saveData,
  showScreen,
} from "../../../shared/legacy.js";
import { hasFreeSheet, openFreeSheet } from "../../../shared/legacy-grids.js";
import { openNewGrid } from "../create/new-grid.js";
import { createLevelSelect } from "../drawing/level-select.js";
import { listGrids } from "../model/tune-grids.js";
import { changeTextSize } from "../settings.js";
import { render } from "../templates.js";
import { filterTunes, groupTunes, listValues, sortByTitle, UNKNOWN } from "./filters.js";
import { createGridCard } from "./grid-card.js";
import { readGridFromScore } from "../score/read-chords.js";

const TEXT_STEP = 3;

/** `set` : numéro de la suite choisie, ou vide. */
const filters = { set: "", rhythm: "", key: "", author: "", grouping: "rhythm" };
/** Groupes repliés, comme `rhythm|reel`. */
const closedGroups = new Set();

const hasBars = (tune) => Boolean(tune.grid?.m?.length);
const listTunesWithGrid = () => getTunes().filter(hasBars);
const compareNames = (a, b) => a.localeCompare(b);

export function showGridScreen() {
  const { content, refs } = render("grid-list");
  const draw = () => drawList(refs.list, refs.search.value);
  refs.create.addEventListener("click", () => openNewGrid());
  refs.detect.addEventListener("click", detectGrids);
  refs.search.addEventListener("input", draw);
  fillFreeSheets(refs);
  fillFilters(refs, draw);
  refs.level.replaceWith(createLevelSelect(draw));
  const resize = (step) => () => {
    changeTextSize(step);
    draw();
  };
  refs.smaller.addEventListener("click", resize(-TEXT_STEP));
  refs.larger.addEventListener("click", resize(TEXT_STEP));
  draw();
  showScreen(content);
}

function fillFreeSheets({ freeSheets, freeCount, freeList }) {
  const tunes = getTunes()
    .filter(hasFreeSheet)
    .sort((a, b) => displayTitle(a.title).localeCompare(displayTitle(b.title)));
  if (!tunes.length) {
    freeSheets.remove();
    return;
  }
  freeCount.textContent = `(${tunes.length})`;
  freeList.append(
    ...tunes.map((tune) => {
      const { button } = render("free-sheet-link").refs;
      button.textContent = displayTitle(tune.title);
      button.addEventListener("click", () =>
        openFreeSheet(tune.id, { isEditing: false, onClose: showGridScreen }),
      );
      return button;
    }),
  );
}

function fillFilters(refs, draw) {
  const tunes = listTunesWithGrid();
  const toOption = (value) => ({ value, label: value });
  addOptions(refs.set, [
    { value: "", label: `Tous les morceaux avec grille (${tunes.length})` },
    ...getSets().map(({ name }, index) => ({ value: index, label: `Suite : ${name}` })),
  ]);
  addOptions(refs.rhythm, listValues(tunes, "rhythm", compareRhythms).map(toOption));
  addOptions(refs.key, listValues(tunes, "key").map(toOption));
  const hasOthersGrids = tunes.some((tune) => listGrids(tune).some((grid) => grid.from));
  if (!hasOthersGrids) refs.author.remove();
  for (const name of Object.keys(filters)) {
    const select = refs[name];
    select.value = filters[name];
    select.addEventListener("change", () => {
      filters[name] = select.value;
      draw();
    });
  }
}

function drawList(list, text) {
  const set = filters.set !== "" && getSets()[filters.set];
  const candidates = set ? set.ids.map(findTune).filter(Boolean) : listTunesWithGrid();
  const tunes = filterTunes(candidates, { ...filters, text }, normalizeTitle);
  const redraw = () => drawList(list, text);
  const createCard = (tune) => createGridCard(tune, { redraw, refresh: showGridScreen });
  if (!tunes.length) {
    list.replaceChildren(render("no-grid").content);
    return;
  }
  const { grouping } = filters;
  if (set || !grouping) {
    list.replaceChildren(...(set ? tunes : sortByTitle(tunes)).map(createCard));
    return;
  }
  const compare = grouping === "rhythm" ? compareRhythms : compareNames;
  list.replaceChildren(
    ...groupTunes(tunes, grouping, compare).flatMap((group) => {
      const id = `${grouping}|${group.name}`;
      const isOpen = !closedGroups.has(id);
      const header = createGroupHeader(group, isOpen, () => {
        if (isOpen) closedGroups.add(id);
        else closedGroups.delete(id);
        redraw();
      });
      return [header, ...(isOpen ? group.tunes.map(createCard) : [])];
    }),
  );
}

function createGroupHeader({ name, tunes }, isOpen, onToggle) {
  const { header, ...refs } = render("grid-group").refs;
  header.classList.toggle("open", isOpen);
  refs.name.textContent = name === UNKNOWN ? "Non précisé" : name;
  refs.count.textContent = tunes.length;
  header.addEventListener("click", onToggle);
  return header;
}

function detectGrids() {
  let count = 0;
  for (const tune of getTunes()) {
    const grid = !hasBars(tune) && readGridFromScore(tune.abc);
    if (!grid) continue;
    tune.grid = grid;
    count++;
  }
  if (!count) {
    notify("Aucun nouvel accord trouvé dans les partitions.");
    return;
  }
  saveData();
  const plural = count > 1 ? "s" : "";
  notify(`${count} grille${plural} créée${plural} à partir des accords des partitions.`);
  showGridScreen();
}
