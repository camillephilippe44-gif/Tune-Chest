/** Redessine la navigation autour de l'écran : barre du bas, menu, titre. */
import { showBandTogether } from "../../bridges/band.js";
import { isTester } from "../../bridges/roles.js";
import { canUseSpace } from "./access.js";
import { drawBack } from "./back.js";
import { drawBottomBar } from "./bottom-bar.js";
import { readCounts } from "./counts.js";
import { drawHeader } from "./header.js";
import { drawMenu, isMenuOpen } from "./menu.js";
import { followTab, state } from "./state.js";
import { findSpace } from "./tabs.js";

/** Onglets qui ont changé de nom. */
const RENAMED_TABS = { band: "bda", bdc: "bdr" };
/** Onglets réservés aux testeurs → onglet montré aux autres. */
const REPLACED_TABS = { kelly: "cat", live: "setlist" };

export function drawNavigation() {
  state.tab = findAllowedTab(state.tab);
  followTab();
  const counts = readCounts();
  drawMenu(counts);
  drawBottomBar(counts, isMenuOpen());
  drawHeader(counts);
  drawBack();
}

/** Onglet à montrer à la place d'un onglet ancien, ou auquel la personne n'a pas accès. */
function findAllowedTab(tab) {
  if (tab === "bdc") showBandTogether();
  const current = RENAMED_TABS[tab] || tab;
  const allowed = isTester() ? current : REPLACED_TABS[current] || current;
  const space = findSpace(allowed, state.space);
  return allowed === "songs" || !space || canUseSpace(space) ? allowed : "cat";
}
