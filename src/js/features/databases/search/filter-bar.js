/** Listes déroulantes des filtres de la recherche. */
import { addOptions } from "../../../shared/dom.js";
import { render } from "../templates.js";
import {
  addFilter,
  clearFilters,
  getFilter,
  hasFilters,
  listFilters,
  removeFilter,
  setFilter,
} from "./filters.js";

/** `onChange` relance la recherche. */
export function showFilterBar(container, onChange) {
  const redraw = () => showFilterBar(container, onChange);
  const apply = (change) => {
    change();
    redraw();
    onChange();
  };
  const { content, refs } = render("filter-bar");
  const { shown, addable } = listFilters();
  refs.filters.replaceWith(...shown.map((filter) => createFilter(filter, apply)));
  addOptions(
    refs.add,
    addable.map(({ name, label }) => ({ value: name, label })),
  );
  if (!addable.length) refs.add.remove();
  refs.add.addEventListener("change", () => {
    addFilter(refs.add.value);
    redraw();
  });
  if (!hasFilters()) refs.clear.remove();
  refs.clear.addEventListener("click", () => apply(clearFilters));
  container.replaceChildren(content);
}

function createFilter({ name, label, options, isRemovable }, apply) {
  const { content, refs } = render("filter");
  refs.label.textContent = label;
  addOptions(refs.value, options);
  refs.value.value = getFilter(name);
  refs.value.addEventListener("change", () => apply(() => setFilter(name, refs.value.value)));
  if (!isRemovable) refs.remove.remove();
  refs.remove.addEventListener("click", () => apply(() => removeFilter(name)));
  return content;
}
