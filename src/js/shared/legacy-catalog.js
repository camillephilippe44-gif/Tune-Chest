/** Pont vers le catalogue : filtres et morceau déplié (js/features/catalog/state.js), suites. */
/* global S, doSearch, shPoolT, shPoolC, bdSong */
/* global catalogFilters, openTuneId:writable, tab:writable, sq:writable */
import { getSongs, goToTab, openTab } from "./legacy.js";

const WIDE_LAYOUT_WIDTH = 1100;

export const getFilters = () => catalogFilters;
export const getOpenTuneId = () => openTuneId;
export function setOpenTuneId(id) {
  openTuneId = id;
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

/** Montre une suite dans l'onglet Suites, en ouvrant son groupe ; rend sa carte. */
export const revealSet = (index) => window.revealSet(index);

/** Commence une suite avec ces morceaux. */
export function startSet(tuneIds) {
  window.startSet(tuneIds);
}

/** Morceau d'une setlist partagée, ou chanson : ce qui n'est pas dans Mes morceaux. */
export function findOutsideCatalog(id) {
  const hasShared = [S.setlists, S.kelly, S.studs].some((items) => items?.length);
  const shared = hasShared && shPoolT(id);
  if (shared) return shared;
  if (!id.startsWith("g")) return undefined;
  return getSongs().find((song) => song.id === id) || bdSong(id) || shPoolC(id) || undefined;
}
