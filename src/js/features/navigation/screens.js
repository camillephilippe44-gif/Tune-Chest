/** Affiche l'écran de l'onglet choisi, et ce qui l'accompagne. */
import {
  drawScreen,
  leaveScreen,
  showDraftCard,
  showInboxBanner,
  showInvitation,
  showLearningBanner,
  showSelectionBar,
} from "../../bridges/screens.js";
import { getScreenRoot } from "../../bridges/common.js";
import { countUse } from "../../bridges/usage.js";
import { drawNavigation } from "./draw.js";
import { rememberCommunityTab, state } from "./state.js";
import { findSubTabs, getMarkedTab } from "./tabs.js";

/** Écrans où l'on reprend une partition laissée en cours d'écriture. */
const DRAFT_TABS = ["cat", "add", "rec"];

export function showCurrentScreen() {
  countUse(`t:${state.tab}`);
  leaveScreen(state.tab);
  getScreenRoot().classList.toggle("onlyed", state.tab === "newset");
  // Un écran ouvert depuis une liste (session, concert) n'est pas un sous-onglet.
  const isSubTab = getMarkedTab(state.tab) === state.tab;
  if (isSubTab && findSubTabs(state.tab) === "comm") rememberCommunityTab(state.tab);
  drawNavigation();
  drawScreen(state.tab);
  if (DRAFT_TABS.includes(state.tab)) showDraftCard();
  if (state.tab === "cat") showInvitation();
  showInboxBanner();
  if (state.tab === "learn") showLearningBanner();
  showSelectionBar();
}
