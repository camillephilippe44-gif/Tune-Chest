/** Bouton « ⚙ Filtres » et son panneau : répertoire, origine, groupes et tri des suites. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { getSets } from "../../bridges/common.js";
import { openRepertoireManager } from "../../bridges/sets.js";
import { DEFAULT_FILTERS, WITHOUT_CONTEXT, areFiltersChanged, fromMusician } from "./filters.js";
import { redrawList } from "./redraw.js";
import { listRepertoires } from "../../shared/repertoires.js";

export const filters = { ...DEFAULT_FILTERS };
let isOpen = false;

/** Suit un répertoire renommé, ou supprimé (`newName` vide). */
export function renameFilteredContext(name, newName) {
  if (filters.context === name) filters.context = newName;
}

export function fillFilters(refs) {
  refs.search.value = filters.text;
  refs.search.addEventListener("input", () => {
    filters.text = refs.search.value.trim();
    redrawList();
  });
  fillToggle(refs);
  fillChoices(refs);
  refs.manageContexts.addEventListener("click", openRepertoireManager);
}

function fillToggle({ showFilters, filterArrow, filterPanel }) {
  const showState = () => {
    showFilters.classList.toggle("on", isOpen || areFiltersChanged(filters));
    filterArrow.textContent = isOpen ? "▴" : "▾";
    filterPanel.hidden = !isOpen;
  };
  showState();
  showFilters.addEventListener("click", () => {
    isOpen = !isOpen;
    showState();
  });
}

function fillChoices({ context, origin, originRow, learning, grouping, sort }) {
  addOptions(context, [
    { value: "", label: "Tous les répertoires" },
    ...listRepertoires().map((name) => ({ value: name, label: name })),
    { value: WITHOUT_CONTEXT, label: "Sans répertoire" },
  ]);
  const musicians = [...new Set(getSets().map(({ from }) => from))].filter(Boolean).sort();
  if (musicians.length) addOptions(origin, listOrigins(musicians));
  else originRow.remove();
  bindChoice(context, "context");
  bindChoice(origin, "origin");
  bindChoice(learning, "learning");
  bindChoice(grouping, "grouping");
  bindChoice(sort, "sort");
}

const listOrigins = (musicians) => [
  { value: "", label: "Toutes les suites" },
  { value: "me", label: "👤 Mes suites (créées par moi)" },
  { value: "oth", label: "👥 Suites d’autres musiciens" },
  ...musicians.map((name) => ({ value: fromMusician(name), label: `👥 De ${name}` })),
];

function bindChoice(select, name) {
  selectValue(select, filters[name]);
  select.addEventListener("change", () => {
    filters[name] = select.value;
    redrawList();
  });
}
