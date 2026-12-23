/** Pont vers l'ancien code : filtres et carte ouverte du catalogue (js/legacy/06-enseignement.js). */
/* global S, doSearch, shPoolT, shPoolC, SGS, bdSong */
/* global F:writable, open:writable, tab:writable, sq:writable, draft:writable */
import { goToTab, openTab } from "./legacy.js";

const WIDE_LAYOUT_WIDTH = 1100;

/** Filtres : `q` texte, `r` rythme, `k` tonalité, `g` regroupement, `o` tri… (catalog/filters.js) */
export const getFilters = () => F;
export function setFilters(filters) {
  F = filters;
}

/** Identifiant du morceau déplié, ou `null`. */
export const getOpenTuneId = () => open;
export function setOpenTuneId(id) {
  open = id;
}

/** Grand écran : liste à gauche, morceau ouvert à droite. */
export const isWideLayout = () =>
  document.documentElement.classList.contains("wide") && innerWidth >= WIDE_LAYOUT_WIDTH;

/** Cherche un titre dans « Ajouter un morceau ». */
export function searchToAdd(title) {
  sq = title;
  goToTab("add");
  setTimeout(() => {
    const input = document.getElementById("st");
    if (!input) return;
    input.value = title;
    doSearch();
  }, 60);
}

/** Commence une suite avec ces morceaux. */
export function startSet(tuneIds) {
  draft = { name: "", ids: tuneIds, ctx: [], q: "", fr: "", fk: "" };
  openTab("sets");
}

/** Morceau d'une setlist partagée, ou chanson : ce qui n'est pas dans Mes morceaux. */
export function findOutsideCatalog(id) {
  const hasShared = [S.setlists, S.kelly, S.studs].some((items) => items?.length);
  const shared = hasShared && shPoolT(id);
  if (shared) return shared;
  if (!id.startsWith("g")) return undefined;
  return SGS().find((song) => song.id === id) || bdSong(id) || shPoolC(id) || undefined;
}
