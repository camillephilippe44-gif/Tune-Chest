/** Catalogue affiché : rechargé tout seul quand son musicien vient de le changer. */
import { getActiveTab, isPlaying } from "../../../bridges/common.js";
import { isBusy } from "../../../shared/busy.js";
import { visit } from "../state.js";
import { fetchCatalogue, fetchCatalogueDate } from "../store.js";
import { isSelecting } from "./selection.js";

const PERIOD_MS = 30000;

let redraw = null;

/** `onChange` redessine le catalogue affiché. */
export function watchCatalogue(onChange) {
  if (!redraw) {
    setInterval(refreshCatalogue, PERIOD_MS);
    document.addEventListener("visibilitychange", refreshCatalogue);
  }
  redraw = onChange;
}

/** On n'interrompt ni une écoute, ni une saisie, ni une sélection : ce sera pour la fois d'après. */
const canRefresh = (musician) =>
  Boolean(visit.catalogue) &&
  visit.musician === musician &&
  !document.hidden &&
  getActiveTab() === "mus" &&
  !(isSelecting() || isBusy() || isPlaying());

export async function refreshCatalogue() {
  const { musician } = visit;
  if (!canRefresh(musician)) return;
  try {
    if ((await fetchCatalogueDate(musician.user_id)) === visit.updatedAt) return;
    const fresh = await fetchCatalogue(musician.user_id);
    if (!canRefresh(musician)) return;
    Object.assign(visit, fresh);
    const top = window.scrollY;
    redraw();
    window.scrollTo(0, top);
  } catch (error) {
    console.warn("Catalogue non rechargé", error);
  }
}
