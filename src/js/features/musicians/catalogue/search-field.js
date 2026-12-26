/** Recherche dans les suites, grilles et chansons d'un musicien ; le texte est commun aux onglets. */
import { normalizeTitle } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { filters } from "./filter-panel.js";

export function createSearchField(placeholder, onChange) {
  const { content, refs } = render("catalogue-search");
  refs.search.placeholder = placeholder;
  refs.search.value = filters.query;
  refs.search.addEventListener("input", () => {
    filters.query = refs.search.value;
    onChange();
  });
  return content;
}

/** Vrai si l'un des titres contient le texte cherché. */
export function matchesSearch(titles) {
  const query = normalizeTitle(filters.query);
  return !query || titles.some((title) => normalizeTitle(title || "").includes(query));
}
