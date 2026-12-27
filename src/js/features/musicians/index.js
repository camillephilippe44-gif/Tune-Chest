/** Onglet Musiciens : liste, catalogue d'un musicien, import de ses morceaux. */
import { provide } from "../../bridges/registry.js";
import { getActiveTab, goToTab, openTab, scrollToTop } from "../../bridges/common.js";
import { loadMissingRoles } from "../../bridges/roles.js";
import { indexOwnTunes } from "./catalogue/own-tunes.js";
import { showCatalogue, startCatalogue } from "./catalogue/screen.js";
import { quitSelection } from "./catalogue/selection.js";
import { importTunes } from "./importing/import-tunes.js";
import { showList } from "./list.js";
import { forgetEverything, listState, visit } from "./state.js";
import { createSubscriptionBar } from "./subscriptions/bar.js";
import { forgetSubscribedCatalogues } from "./subscriptions/cache.js";
import { showSubscribedSets } from "./subscriptions/screen.js";

/** Liste à montrer à la prochaine arrivée dans l'onglet. */
let nextRelation = "all";

function showMusicians() {
  loadMissingRoles();
  return visit.musician ? showCatalogue(showMusicians) : showList(openMusician);
}

function openMusician(musician) {
  startCatalogue(musician);
  showMusicians();
}

/** Appelé quand on touche un onglet de la barre du bas, avant l'affichage. */
function prepareNavigation(nextTab) {
  quitSelection();
  if (nextTab !== "mus" || getActiveTab() === "mus") return;
  listState.relation = nextRelation;
  nextRelation = "all";
}

function openRequests() {
  if (getActiveTab() === "mus") {
    listState.relation = "req";
    openTab("mus");
  } else {
    nextRelation = "req";
    goToTab("mus");
  }
  scrollToTop();
}

provide({
  // Appelés par js/features/navigation/.
  showMusiciansScreen: showMusicians,
  prepareMusicians: prepareNavigation,
  showSubscribedSets,
  // Appelé par l'onglet Suites.
  createSubscriptionBar,
  // Appelés par js/bridges/common.js et legacy-account.js.
  openMusicianRequests: openRequests,
  forgetMusicians() {
    forgetEverything();
    forgetSubscribedCatalogues();
  },
  // Utilisés par les sessions, le Groupe et les invitations.
  importMusicianTunes: importTunes,
  indexOwnTunes,
});
