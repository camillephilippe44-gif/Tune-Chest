/** Où l'on se trouve : onglet, espace, et derniers onglets utilisés, retrouvés d'une fois à l'autre. */
import { BAND_SPACE, canUseSpace, SESSION, TEACHING_SPACE } from "./access.js";
import { findSpace, REMEMBERED_SESSION_TABS } from "./tabs.js";

const FIRST_TABS = { [SESSION]: "cat", [BAND_SPACE]: "bda", [TEACHING_SPACE]: "crs" };

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}

function readLastTabs() {
  try {
    return { ...FIRST_TABS, ...JSON.parse(read("tc_spl")) };
  } catch {
    return { ...FIRST_TABS };
  }
}
const lastTabs = readLastTabs();

export const state = {
  tab: "cat",
  space: read("tc_space") || SESSION,
  /** Dernier onglet ouvert dans chaque groupe de sous-onglets. */
  lastSubTabs: { tools: read("tc_toolt") || "rnd", comm: read("tc_comt") || "mus" },
};

export const getLastTab = (space) => lastTabs[space] || FIRST_TABS[space];

export function rememberSubTab(group, tab) {
  state.lastSubTabs[group] = tab;
  write(group === "tools" ? "tc_toolt" : "tc_comt", tab);
}

export function setSpace(space) {
  state.space = space;
  write("tc_space", space);
}

/** Espace affiché ; Session si la personne n'a pas accès au sien. */
export const getShownSpace = () => (canUseSpace(state.space) ? state.space : SESSION);

/** Passe dans l'espace de l'onglet affiché, et retient cet onglet pour y revenir. */
export function followTab() {
  const { tab } = state;
  const space = findSpace(tab, state.space);
  const isElsewhere = space && canUseSpace(space);
  if (isElsewhere && space !== state.space) setSpace(space);
  const isSessionTab = state.space === SESSION && REMEMBERED_SESSION_TABS.includes(tab);
  if (!isElsewhere && !isSessionTab) return;
  lastTabs[state.space] = tab;
  write("tc_spl", JSON.stringify(lastTabs));
}
