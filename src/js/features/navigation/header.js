/** Haut de l'écran : nom et couleur de l'appli, Communauté, sous-onglets et titre. */
import { createIcon } from "../../shared/icons/icons.js";
import { translate } from "../../bridges/common.js";
import { getTeachingSide, listTeachingSides } from "../../bridges/teaching.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { SESSION, TEACHING } from "../../shared/apps.js";
import { APPS, hasSeveralApps } from "./access.js";
import { state } from "./state.js";
import {
  findSpace,
  findLearningPart,
  findSubTabs,
  findTitle,
  getMarkedSubTab,
  getMarkedTab,
  listInnerTabs,
  listSubTabs,
  SESSIONS_TAB,
} from "./tabs.js";
import { addCount, render } from "./templates.js";

const getSubTabs = () => document.getElementById("vseg");
const getAppNameHolder = () => document.getElementById("spl");
const getTitle = () => document.getElementById("vt");
const getSessionsButton = () => document.getElementById("agb");
const getCommunityButton = () => document.getElementById("imb");

let hasMessages = false;

export function mountHeader({ onSubTab, onAppName, onSessions, onCommunity, onTitleLink, onSide }) {
  getSubTabs().addEventListener("click", ({ target }) => {
    const button = target.closest("[data-sg], [data-side]");
    if (button?.dataset.side) onSide(button.dataset.side);
    else if (button) onSubTab(button.dataset.sg);
  });
  getAppNameHolder().parentElement.addEventListener("click", ({ target }) => {
    if (!target.closest("button")) onAppName();
  });
  // Juste après une publication, la page peut être l'ancienne, sans ce bouton.
  getSessionsButton()?.addEventListener("click", onSessions);
  getCommunityButton().addEventListener("click", () => onCommunity(hasMessages));
  getTitle().addEventListener("click", ({ target }) => {
    const link = target.closest("[data-title-link]");
    if (link) onTitleLink(link.dataset.titleLink);
  });
}

export function drawHeader(counts) {
  drawAppName();
  const group = findSubTabs(state.tab, state.space);
  const isSessions = getMarkedTab(state.tab) === SESSIONS_TAB;
  drawSessionsButton(isSessions);
  drawCommunityButton(counts.inb, group === "comm" && !isSessions);
  const rows = group ? [createSubTabs(group, counts), ...createInnerTabs(counts)] : createSides();
  getSubTabs().replaceChildren(...rows);
  drawTitle(counts);
  // « Apprendre » : le titre passe au-dessus des onglets.
  if (group === "practice") getTitle().after(getSubTabs());
  else getTitle().before(getSubTabs());
}

/** Raccourci vers « Sessions / concerts », dans ReelMate seulement. */
function drawSessionsButton(isSelected) {
  const button = getSessionsButton();
  if (!button) return;
  button.hidden = state.space !== SESSION;
  button.classList.toggle("on", isSelected);
}

/** Des personnes d'ordinaire ; une bulle et un nombre rouge quand un message attend. */
function drawCommunityButton(messageCount, isSelected) {
  hasMessages = messageCount > 0;
  const button = getCommunityButton();
  const name = translate(hasMessages ? "Messages reçus" : "Communauté");
  button.setAttribute("aria-label", name);
  button.title = name;
  button.classList.toggle("on", isSelected);
  button.replaceChildren(createIcon(hasMessages ? "message" : "people"));
  addCount(button, messageCount);
}

function drawTitle(counts) {
  const tab = getMarkedTab(state.tab);
  const title = translate(findTitle(tab, state.space)).replace(/^\S+\s/, "");
  const learningPart = findLearningPart(tab);
  getTitle().replaceChildren(...(title ? [title] : []), ...(learningPart ? [createLink()] : []));

  function createLink() {
    const { button } = render("title-link").refs;
    button.dataset.titleLink = learningPart;
    button.prepend(createIcon("target"));
    addCount(button, counts[learningPart]);
    return button;
  }
}

/**
 * « Band » ou « Teach » en grand sous « ReelMate », et la couleur de l'appli (spaces.css). ReelMate
 * n'a la sienne que pour qui a plusieurs applis.
 */
function drawAppName() {
  const page = document.documentElement;
  const isSession = state.space === SESSION;
  if (isSession && !hasSeveralApps()) {
    delete page.dataset.space;
    getAppNameHolder().replaceChildren();
    return;
  }
  const isNewColor = page.dataset.space !== state.space;
  page.dataset.space = state.space;
  if (isNewColor) colorBrowserBar(page);
  const { content, refs } = render("space-name");
  setTextOrRemove(refs.name, !isSession && APPS.find(({ id }) => id === state.space).name);
  if (!hasSeveralApps()) refs.arrow.remove();
  getAppNameHolder().replaceChildren(content);
}

/** Haut de l'écran sur Android et dans Safari. */
function colorBrowserBar(page) {
  const color = getComputedStyle(page).getPropertyValue("--space").trim();
  if (color) document.querySelector('meta[name="theme-color"]').content = color;
}

/** « J'enseigne » et « J'apprends », en haut des écrans de cours, pour qui fait les deux. */
function createSides() {
  const isInCourses = findSpace(state.tab, state.space) === TEACHING;
  if (!isInCourses || listTeachingSides().length < 2) return [];
  const { content, refs } = render("sides");
  for (const button of refs.sides.children) {
    const isOn = button.dataset.side === getTeachingSide();
    button.classList.toggle("on", isOn);
    button.setAttribute("aria-pressed", String(isOn));
  }
  return [content];
}

const createSubTabs = (group, counts) =>
  createTabs("sub-tabs", listSubTabs(group, state.space), getMarkedSubTab(state.tab), counts);

/** Morceaux, suites ou chansons, sous « À apprendre ». */
function createInnerTabs(counts) {
  const tabs = listInnerTabs(state.tab);
  return tabs.length ? [createTabs("inner-tabs", tabs, state.tab, counts)] : [];
}

function createTabs(template, tabs, current, counts) {
  const { content, refs } = render(template);
  refs.tabs.append(
    ...tabs.map(([id, name]) => {
      const { button, icon } = render("sub-tab").refs;
      const space = name.indexOf(" ");
      button.dataset.sg = id;
      button.classList.toggle("on", id === current);
      icon.textContent = name.slice(0, space);
      button.append(name.slice(space + 1));
      addCount(button, counts[id]);
      return button;
    }),
  );
  return content;
}
