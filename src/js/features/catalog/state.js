/** Filtres choisis et morceau déplié dans Mes morceaux et À apprendre. */
import { exposeStateToLegacy } from "../../shared/legacy.js";
import { DEFAULT_FILTERS } from "./filters.js";

const state = {
  /** `q` texte, `r` rythme, `k` tonalité, `g` regroupement, `o` tri… (filters.js) */
  filters: { ...DEFAULT_FILTERS },
  openTuneId: null,
};

export const getFilters = () => state.filters;
export const setFilters = (filters) => Object.assign(state, { filters });
/** Identifiant du morceau déplié, ou `null`. */
export const getOpenTuneId = () => state.openTuneId;
export const setOpenTuneId = (openTuneId) => Object.assign(state, { openTuneId });

// Pour les autres écrans, par le pont js/shared/legacy-catalog.js.
exposeStateToLegacy({
  catalogFilters: { get: getFilters },
  openTuneId: { get: getOpenTuneId, set: setOpenTuneId },
});
