/** Haut de l'écran : espace affiché sous le nom de l'appli, Communauté, sous-onglets et titre. */
import { createIcon } from "../../shared/icons/icons.js";
import { translate } from "../../bridges/common.js";
import { hasSeveralSpaces, SESSION, SPACES } from "./access.js";
import { getShownSpace, state } from "./state.js";
import {
  findSubTabs,
  findTitle,
  findTitleLink,
  getMarkedTab,
  listSubTabs,
  SESSIONS_TAB,
} from "./tabs.js";
import { addCount, render } from "./templates.js";

const getSubTabs = () => document.getElementById("vseg");
const getSpaceName = () => document.getElementById("spl");
const getTitle = () => document.getElementById("vt");
const getSessionsButton = () => document.getElementById("agb");
const getCommunityButton = () => document.getElementById("imb");

let hasMessages = false;

export function mountHeader({ onSubTab, onAppName, onSessions, onCommunity, onTitleLink }) {
  getSubTabs().addEventListener("click", ({ target }) => {
    const button = target.closest("[data-sg]");
    if (button) onSubTab(button.dataset.sg);
  });
  getSpaceName().parentElement.addEventListener("click", ({ target }) => {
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
  drawSpaceName();
  const group = findSubTabs(state.tab, getShownSpace());
  const isSessions = getMarkedTab(state.tab) === SESSIONS_TAB;
  drawSessionsButton(isSessions);
  drawCommunityButton(counts.inb, group === "comm" && !isSessions);
  getSubTabs().replaceChildren(...(group ? [createSubTabs(group, counts)] : []));
  drawTitle(counts);
  // « À apprendre » : son titre passe au-dessus de ses onglets.
  if (group === "learn") getTitle().after(getSubTabs());
  else getTitle().before(getSubTabs());
}

/** Raccourci vers « Sessions / concerts », dans l'espace Session seulement. */
function drawSessionsButton(isSelected) {
  const button = getSessionsButton();
  if (!button) return;
  button.hidden = getShownSpace() !== SESSION;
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
  const title = translate(findTitle(tab, getShownSpace())).replace(/^\S+\s/, "");
  const link = title && findTitleLink(tab);
  getTitle().replaceChildren(...(title ? [title] : []), ...(link ? [createLink(link)] : []));

  function createLink({ tab: linkedTab, name, isBack }) {
    const { button, label } = render("title-link").refs;
    button.dataset.titleLink = linkedTab;
    button.prepend(isBack ? "‹" : createIcon("book"));
    label.textContent = name;
    addCount(button, isBack ? 0 : counts[linkedTab]);
    return button;
  }
}

/** Le nom de l'espace, et sa couleur sur toute l'appli (spaces.css). */
function drawSpaceName() {
  const page = document.documentElement;
  if (!hasSeveralSpaces()) {
    delete page.dataset.space;
    getSpaceName().replaceChildren();
    return;
  }
  const isNewColor = page.dataset.space !== getShownSpace();
  page.dataset.space = getShownSpace();
  if (isNewColor) colorBrowserBar(page);
  const { content, refs } = render("space-name");
  refs.name.textContent = SPACES.find(({ id }) => id === getShownSpace()).name;
  getSpaceName().replaceChildren(content);
}

/** Haut de l'écran sur Android et dans Safari. */
function colorBrowserBar(page) {
  const color = getComputedStyle(page).getPropertyValue("--space").trim();
  if (color) document.querySelector('meta[name="theme-color"]').content = color;
}

function createSubTabs(group, counts) {
  const { content, refs } = render("sub-tabs");
  const current = getMarkedTab(state.tab);
  refs.tabs.append(
    ...listSubTabs(group, getShownSpace()).map(([id, name]) => {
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
