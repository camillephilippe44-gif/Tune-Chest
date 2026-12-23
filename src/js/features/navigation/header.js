/** Haut de l'écran : espace affiché sous le nom de l'appli, sous-onglets et titre. */
import { translate } from "../../bridges/common.js";
import { hasSeveralSpaces, SPACES } from "./access.js";
import { getShownSpace, state } from "./state.js";
import { findSubTabs, findTitle, getMarkedTab, listSubTabs } from "./tabs.js";
import { addCount, render } from "./templates.js";

const getSubTabs = () => document.getElementById("vseg");
const getSpaceName = () => document.getElementById("spl");

export function mountHeader({ onSubTab, onAppName, onMessages }) {
  getSubTabs().addEventListener("click", ({ target }) => {
    const button = target.closest("[data-sg]");
    if (button) onSubTab(button.dataset.sg);
  });
  getSpaceName().parentElement.addEventListener("click", ({ target }) => {
    if (!target.closest("button")) onAppName();
  });
  document.getElementById("imb").addEventListener("click", onMessages);
}

export function drawHeader(counts) {
  drawSpaceName();
  const group = findSubTabs(state.tab);
  getSubTabs().replaceChildren(...(group ? [createSubTabs(group, counts)] : []));
  const title = translate(findTitle(getMarkedTab(state.tab)));
  document.getElementById("vt").textContent = title.replace(/^\S+\s/, "");
}

function drawSpaceName() {
  if (!hasSeveralSpaces()) {
    getSpaceName().replaceChildren();
    return;
  }
  const { content, refs } = render("space-name");
  refs.name.textContent = SPACES.find(({ id }) => id === getShownSpace()).name;
  getSpaceName().replaceChildren(content);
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
      addCount(button, id === "inb" ? counts.inb : 0);
      return button;
    }),
  );
  return content;
}
