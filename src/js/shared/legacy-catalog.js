/** Pont vers le catalogue : filtres et morceau déplié (js/features/catalog/state.js), suites. */
/* global Databases, SharedDocuments, bdSong */
/* global catalogFilters, openTuneId:writable */
import {
  getActiveTab,
  getData,
  getSongs,
  goToSessionSpace,
  goToTab,
  openTab,
  stopPlayback,
} from "./legacy.js";

const WIDE_LAYOUT_WIDTH = 1100;
/** Le temps que la liste soit dessinée. */
const SCROLL_DELAY_MS = 80;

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
  Databases.setSearchText(title);
  goToTab("add");
}

/** Montre un morceau du catalogue, sa carte ouverte. */
export function openTuneInCatalog(tune) {
  stopPlayback();
  setOpenTuneId(String(tune.id));
  catalogFilters.q = "";
  openTab(tune.learn ? "learn" : "cat");
  setTimeout(() => {
    const card = findCard(tune);
    if (card) {
      card.scrollIntoView({ block: "start" });
      return;
    }
    // Un filtre le cache, ou il est trop loin dans la liste : on cherche son titre.
    catalogFilters.q = tune.title;
    openTab(getActiveTab());
    findCard(tune)?.scrollIntoView({ block: "start" });
  }, SCROLL_DELAY_MS);
}
const findCard = ({ id }) => document.querySelector(`.card.tc[data-id="${id}"]`);

/** Montre une suite dans l'onglet Suites, en ouvrant son groupe ; rend sa carte. */
export const revealSet = (index) => window.revealSet(index);

/** Commence une suite avec ces morceaux. */
export function startSet(tuneIds) {
  window.startSet(tuneIds);
}

/** Morceau d'une setlist partagée, ou chanson : ce qui n'est pas dans Mes morceaux. */
export function findOutsideCatalog(id) {
  const { setlists, kelly, studs } = getData();
  const hasShared = [setlists, kelly, studs].some((items) => items?.length);
  const shared = hasShared && SharedDocuments.findTune(id);
  if (shared) return shared;
  if (!id.startsWith("g")) return undefined;
  return (
    getSongs().find((song) => song.id === id) ||
    bdSong(id) ||
    SharedDocuments.findSong(id) ||
    undefined
  );
}

/** Même chose depuis un autre espace (Groupe, Enseignement). */
export function openTuneCard(tune) {
  goToSessionSpace();
  openTuneInCatalog(tune);
}
