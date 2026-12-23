/** Assemble l'écran : les trois onglets et leurs panneaux. */
import {
  compareRhythms,
  getScreenRoot,
  getTunes,
  showScreen,
  stopPlayback,
} from "../../bridges/common.js";
import { mountBlindTest } from "./blind-test.js";
import { mountKeyDie } from "./key-die.js";
import { mountRandomSet } from "./random-set.js";
import { render } from "./templates.js";

let activeTab = "set";

export function showRandomScreen() {
  const rhythms = listRhythms();
  if (!rhythms.length) {
    showScreen(render("empty").content);
    return;
  }

  const { content, refs } = render("screen");
  showScreen(content);
  const screen = getScreenRoot();
  selectTab(screen, activeTab);
  refs.tabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    stopPlayback();
    selectTab(screen, button.dataset.tab);
  });

  mountKeyDie(refs);
  mountRandomSet(refs, rhythms);
  mountBlindTest(refs, rhythms);
}

/** Rythmes des morceaux jouables (avec partition), dans l'ordre habituel de l'appli. */
function listRhythms() {
  const playable = getTunes().filter((tune) => tune.abc && tune.rhythm !== "?");
  return [...new Set(playable.map((tune) => tune.rhythm))].sort(compareRhythms);
}

function selectTab(screen, name) {
  activeTab = name;
  for (const panel of screen.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== name;
  }
  for (const button of screen.querySelectorAll("[data-tab]")) {
    button.classList.toggle("on", button.dataset.tab === name);
  }
}
