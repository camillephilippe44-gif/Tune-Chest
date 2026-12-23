/** Panneau « ⚙ Filtres » du catalogue d'un musicien. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { render } from "../templates.js";
import { FIXED_FILTERS, OPTIONAL_FILTERS } from "./filter-choices.js";
import { DEFAULT_FILTERS } from "./filters.js";

/** Filtres en cours, remis à zéro à chaque nouveau musicien. */
export const filters = { ...DEFAULT_FILTERS };
/** Filtres facultatifs affichés ; gardés d'un musicien à l'autre. */
const chosen = new Set();
let isOpen = false;
let isMenuOpen = false;

export function resetFilters(changes = {}) {
  Object.assign(filters, DEFAULT_FILTERS, changes);
  isMenuOpen = false;
}

/** « N en commun », « N que tu n'as pas » : règle le filtre, ou le retire s'il l'était déjà. */
export function toggleSharedFilter(value) {
  filters.shared = filters.shared === value ? "" : value;
  chosen.add("shared");
}

/** `onChange` : la liste change. `redraw` : le panneau aussi. */
export function fillFilterPanel(refs, tunes, { onChange, redraw }) {
  const offered = OPTIONAL_FILTERS.filter(({ choices }) => choices(tunes).length);
  const shown = offered.filter(({ id }) => chosen.has(id));
  const hidden = offered.filter(({ id }) => !chosen.has(id));
  const actions = { onChange, redraw };

  fillToggle(refs, countActive(shown), redraw);
  refs.filters.hidden = !isOpen;
  for (const [id, choices] of Object.entries(FIXED_FILTERS)) {
    fillSelect(refs[id], id, choices(tunes), onChange);
  }
  refs.chosenFilters.replaceWith(...shown.map((filter) => createChosen(filter, tunes, actions)));
  fillMenu(refs, hidden, redraw);
  refs.reset.addEventListener("click", () => {
    resetFilters();
    redraw();
  });
}

/** Filtres et tris qui ne sont plus à leur valeur de départ. */
function countActive(shown) {
  const names = ["rhythm", "key", "sortBy", "groupBy", ...shown.map(({ id }) => id)];
  return names.filter((name) => filters[name] !== DEFAULT_FILTERS[name]).length;
}

function fillToggle(refs, activeCount, redraw) {
  refs.showFilters.classList.toggle("on", isOpen || activeCount > 0);
  refs.filterCount.textContent = activeCount;
  refs.filterCount.hidden = !activeCount;
  refs.filterArrow.textContent = isOpen ? "▴" : "▾";
  refs.showFilters.addEventListener("click", () => {
    isOpen = !isOpen;
    redraw();
  });
}

function fillSelect(select, id, choices, onChange) {
  addOptions(select, choices);
  selectValue(select, filters[id]);
  select.addEventListener("change", () => {
    filters[id] = select.value;
    onChange();
  });
}

function createChosen({ id, choices }, tunes, { onChange, redraw }) {
  const { content, refs } = render("chosen-filter");
  fillSelect(refs.select, id, choices(tunes), onChange);
  refs.remove.addEventListener("click", () => {
    chosen.delete(id);
    filters[id] = DEFAULT_FILTERS[id];
    redraw();
  });
  return content;
}

function fillMenu(refs, hidden, redraw) {
  if (!hidden.length) refs.addFilterRow.remove();
  refs.addFilter.addEventListener("click", () => {
    isMenuOpen = !isMenuOpen;
    redraw();
  });
  if (!isMenuOpen || !hidden.length) {
    refs.filterMenu.remove();
    return;
  }
  for (const { id, name } of hidden) {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", () => {
      chosen.add(id);
      isMenuOpen = false;
      redraw();
    });
    refs.filterMenu.append(button);
  }
}
