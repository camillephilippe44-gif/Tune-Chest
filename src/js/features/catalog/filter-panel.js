/** Panneau « ⚙ Filtres » : tri, regroupement et filtres choisis par la personne. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { getActiveTab, notify, readStored, writeStored } from "../../shared/legacy.js";
import { getFilters, setFilters } from "../../shared/legacy-catalog.js";
import { FILTERS, OPTIONAL_FILTERS } from "./filter-choices.js";
import { DEFAULT_FILTERS } from "./filters.js";
import { render } from "./templates.js";

const FIXED_FILTERS = ["o", "wip", "r", "k", "fin", "g", "d"];

const chosen = new Set(readStored("_fv") || []);
let isOpen = false;
let isMenuOpen = false;

const listShown = () => OPTIONAL_FILTERS.filter(({ id }) => chosen.has(id));
const listHidden = () => OPTIONAL_FILTERS.filter(({ id }) => !chosen.has(id));

/** Filtres et tris qui ne sont plus à leur valeur de départ. */
function countActive() {
  const filters = getFilters();
  const names = ["r", "k", "d", "fin", "o", "g", ...listShown().map(({ id }) => id)];
  if (getActiveTab() === "learn") names.push("wip");
  return names.filter((name) => (filters[name] || "") !== DEFAULT_FILTERS[name]).length;
}

/** `onChange` : la liste change. `redraw` : tout l'écran est à refaire. */
export function fillFilterPanel(refs, { onChange, redraw }) {
  const count = countActive();
  refs.showFilters.classList.toggle("on", isOpen || count > 0);
  refs.filterCount.textContent = count;
  refs.filterCount.hidden = !count;
  refs.filterArrow.textContent = isOpen ? "▴" : "▾";
  refs.showFilters.addEventListener("click", () => {
    isOpen = !isOpen;
    redraw();
  });

  refs.filters.hidden = !isOpen;
  if (getActiveTab() !== "learn") refs.learning.remove();
  for (const id of FIXED_FILTERS) fillSelect(refs[`filter-${id}`], id, onChange);
  refs.chosenFilters.replaceWith(
    ...listShown().map((filter) => createChosenFilter(filter, { onChange, redraw })),
  );
  fillMenu(refs, redraw);
  refs.reset.addEventListener("click", () => {
    setFilters({ ...getFilters(), ...DEFAULT_FILTERS });
    isMenuOpen = false;
    redraw();
    notify("Filtres réinitialisés.");
  });
}

function fillSelect(select, id, onChange) {
  const { choices } = FILTERS.find((filter) => filter.id === id);
  addOptions(select, choices());
  selectValue(select, getFilters()[id]);
  select.addEventListener("change", () => {
    getFilters()[id] = select.value;
    onChange();
  });
}

function createChosenFilter({ id }, { onChange, redraw }) {
  const { content, refs } = render("chosen-filter");
  fillSelect(refs.select, id, onChange);
  refs.remove.addEventListener("click", () => {
    chosen.delete(id);
    getFilters()[id] = DEFAULT_FILTERS[id];
    saveChosen();
    redraw();
  });
  return content;
}

function fillMenu(refs, redraw) {
  const hidden = listHidden();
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
      saveChosen();
      redraw();
    });
    refs.filterMenu.append(button);
  }
}

const saveChosen = () => writeStored("_fv", [...chosen]);
