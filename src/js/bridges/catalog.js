/** Catalogue : filtres et morceau déplié (js/features/catalog/state.js), suites. */
import { findGroupTune } from "../shared/ceilidh-groups.js";
import { findCeilidhOnlyTune } from "../shared/ceilidh-tunes.js";
import { app } from "./registry.js";
import {
  getActiveTab,
  getData,
  getSongs,
  goToTab,
  openTab,
  rememberPlace,
  stopPlayback,
} from "./common.js";

const WIDE_LAYOUT_WIDTH = 1100;
/** Le temps que la liste soit dessinée. */
const SCROLL_DELAY_MS = 80;

export const getFilters = () => app.catalogFilters;
export const getOpenTuneId = () => app.openTuneId;
export function setOpenTuneId(id) {
  app.openTuneId = id;
}

/** Grand écran : liste à gauche, morceau ouvert à droite. */
export const isWideLayout = () =>
  document.documentElement.classList.contains("wide") && innerWidth >= WIDE_LAYOUT_WIDTH;

/** Cherche un titre dans « Ajouter un morceau ». */
export function searchToAdd(title) {
  rememberPlace();
  app.databases.setSearchText(title);
  goToTab("add");
}

/** Montre un morceau du catalogue, sa carte ouverte. */
export function openTuneInCatalog(tune) {
  rememberPlace();
  showTuneInCatalog(tune);
}
function showTuneInCatalog(tune) {
  stopPlayback();
  setOpenTuneId(String(tune.id));
  // L'onglet d'abord : les filtres ne sont pas les mêmes partout.
  app.activeTab = tune.learn && !tune.draft ? "learn" : "cat";
  Object.assign(app.catalogFilters, { q: "", dr: tune.draft ? "1" : "" });
  openTab(getActiveTab());
  setTimeout(() => {
    const card = findCard(tune);
    if (card) {
      card.scrollIntoView({ block: "start" });
      return;
    }
    // Un filtre le cache, ou il est trop loin dans la liste : on cherche son titre.
    app.catalogFilters.q = tune.title;
    openTab(getActiveTab());
    findCard(tune)?.scrollIntoView({ block: "start" });
  }, SCROLL_DELAY_MS);
}
const findCard = ({ id }) => document.querySelector(`.card.tc[data-id="${id}"]`);

/** Montre une suite dans l'onglet Suites, en ouvrant son groupe ; rend sa carte. */
export const revealSet = (index) => app.revealSet(index);
/** L'onglet Suites montre les suites en brouillon, ou les autres : celle-ci en fait-elle partie ? */
export const isSetInView = (set) => app.isSetInView(set);

/** Liste de Mes morceaux, pour les morceaux d'un autre écran (js/features/catalog/source.js). */
export const showTuneBrowser = (source) => app.showTuneBrowser(source);
export const leaveTuneBrowser = () => app.leaveTuneBrowser();

/** Commence une suite avec ces morceaux. */
export function startSet(tuneIds) {
  app.startSet(tuneIds);
}

/** Morceau d'un groupe ou d'une setlist partagée, ou chanson : ce qui n'est pas dans Mes morceaux. */
export function findOutsideCatalog(id) {
  const ceilidhTune = findCeilidhOnlyTune(id);
  if (ceilidhTune) return ceilidhTune;
  const { setlists, kelly, studs, bands } = getData();
  // Le répertoire du groupe d'abord : le lot partagé peut être en retard sur lui.
  const bandItem = bands?.length && app.findBandItem(id);
  if (bandItem) return bandItem;
  const groupTune = findGroupTune(id);
  if (groupTune) return groupTune;
  const hasShared = [setlists, kelly, studs, bands].some((items) => items?.length);
  const shared = hasShared && app.sharedDocuments.findTune(id);
  if (shared) return shared;
  if (!id.startsWith("g")) return undefined;
  return getSongs().find((song) => song.id === id) || app.sharedDocuments.findSong(id) || undefined;
}

/** Même chose depuis un autre écran, avec « ‹ Retour ». */
export function openTuneCard(tune) {
  rememberPlace();
  showTuneInCatalog(tune);
}

/** Réglages → Vérifier les doublons (js/features/duplicates/). */
export const openDuplicates = () => app.duplicates.open();
