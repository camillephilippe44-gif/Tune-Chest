/** Onglet Musiciens : liste, catalogue d'un musicien, import de ses morceaux. */
import {
  exposeToLegacy,
  getActiveTab,
  goToTab,
  openTab,
  scrollToTop,
} from "../../shared/legacy.js";
import { loadMissingRoles } from "../../shared/legacy-musicians.js";
import { indexOwnTunes } from "./catalogue/own-tunes.js";
import { showCatalogue, startCatalogue } from "./catalogue/screen.js";
import { quitSelection } from "./catalogue/selection.js";
import { importTunes } from "./importing/import-tunes.js";
import { showList } from "./list.js";
import { getFirstLetter } from "./sections.js";
import { forgetEverything, listState, visit } from "./state.js";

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

exposeToLegacy({
  // Appelés par show() et navGo() (js/legacy/07-catalogue.js et 06-enseignement.js).
  vMus: showMusicians,
  prepareMusicians: prepareNavigation,
  // Appelés par js/shared/legacy.js et legacy-account.js.
  openMusicianRequests: openRequests,
  forgetMusicians: forgetEverything,
  // Utilisés par les sessions, le Groupe et les invitations.
  musImport: importTunes,
  musMine: indexOwnTunes,
  // Index alphabétique des morceaux (js/legacy/13-outils-dictaphone.js).
  azL: getFirstLetter,
});
