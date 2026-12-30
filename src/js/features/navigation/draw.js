/** Redessine la navigation autour de l'écran : barre du bas, menu, titre. */
import { showBandTogether } from "../../bridges/band.js";
import { isTester } from "../../bridges/roles.js";
import { isLearning } from "../../bridges/teaching.js";
import { canUseSpace, isClosed, rememberRights } from "./access.js";
import { drawBack } from "./back.js";
import { drawBottomBar } from "./bottom-bar.js";
import { readCounts } from "./counts.js";
import { drawHeader } from "./header.js";
import { drawMenu, isMenuOpen } from "./menu.js";
import { getFirstTab, rememberLastTab, state } from "./state.js";
import { ACCESS_TAB, findSpace, HOMEWORK } from "./tabs.js";

/** Onglets qui ont changé de nom. */
const RENAMED_TABS = { band: "bda", bdc: "bdr" };
/** Utiles sans avoir accès à l'appli : une invitation arrive dans les messages. */
const OPEN_TABS = ["inb", "inst", "help"];
/** Onglets réservés aux testeurs → onglet montré aux autres. */
const REPLACED_TABS = { kelly: "cat" };

const FIRST_TEACHING_TAB = "crs";

export function drawNavigation() {
  state.tab = findAllowedTab(state.tab);
  rememberRights();
  rememberLastTab();
  document.body.classList.toggle("is-closed", isClosed());
  const counts = readCounts();
  drawMenu(counts);
  drawBottomBar(counts, isMenuOpen());
  drawHeader(counts);
  drawBack();
}

/** Onglet à montrer à la place d'un onglet ancien, ou auquel la personne n'a pas accès. */
function findAllowedTab(tab) {
  if (isClosed()) return OPEN_TABS.includes(tab) ? tab : ACCESS_TAB;
  if (tab === ACCESS_TAB) return getFirstTab();
  if (tab === "bdc") showBandTogether();
  // Côté « J'enseigne », pas de devoirs à faire.
  if (tab === HOMEWORK && !isLearning()) return FIRST_TEACHING_TAB;
  const current = RENAMED_TABS[tab] || tab;
  const allowed = isTester() ? current : REPLACED_TABS[current] || current;
  const space = findSpace(allowed, state.space);
  return allowed === "songs" || !space || canUseSpace(space) ? allowed : getFirstTab();
}
