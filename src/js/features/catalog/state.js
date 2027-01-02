/** Filtres choisis et morceau déplié dans Mes morceaux et À apprendre. */
import { provideState } from "../../bridges/registry.js";
import { DEFAULT_FILTERS } from "./filters.js";
import { getSource } from "./source.js";

const state = {
  /** `q` texte, `r` rythme, `k` tonalité, `g` regroupement, `o` tri… (filters.js) */
  filters: { ...DEFAULT_FILTERS },
  /** Ceux de l'écran qui reprend la liste : chercher dans l'un ne change pas l'autre. */
  sourceFilters: { ...DEFAULT_FILTERS },
  openTuneId: null,
};

const getName = () => (getSource() ? "sourceFilters" : "filters");
export const getFilters = () => state[getName()];
export const setFilters = (filters) => Object.assign(state, { [getName()]: filters });
/** Identifiant du morceau déplié, ou `null`. */
export const getOpenTuneId = () => state.openTuneId;
export const setOpenTuneId = (openTuneId) => Object.assign(state, { openTuneId });

// Pour les autres écrans (js/bridges/catalog.js).
provideState({
  catalogFilters: { get: getFilters },
  openTuneId: { get: getOpenTuneId, set: setOpenTuneId },
});
