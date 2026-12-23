/** Panneau du bas : ses onglets, et le contenu de celui qui est ouvert. */
import { BARS, CHORDS, COLORS, DIAGRAMS, GRID, openTab, preferences } from "../preferences.js";
import { createBarsPanel } from "./bars.js";
import { createChordsPanel } from "./chords.js";
import { createColorsPanel } from "./colors.js";
import { createDiagramsPanel } from "./diagrams.js";
import { createGridPanel } from "./grid.js";

const PANELS = {
  [CHORDS]: createChordsPanel,
  [COLORS]: createColorsPanel,
  [DIAGRAMS]: createDiagramsPanel,
  [BARS]: createBarsPanel,
  [GRID]: createGridPanel,
};

/** Rend la fonction qui redessine le panneau. */
export function mountPanel({ content, tabs }, editor, editorWindow) {
  const buttons = [...tabs.querySelectorAll("[data-tab]")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      openTab(button.dataset.tab);
      editor.form = null;
      editor.redraw();
    });
  }
  return () => {
    const tab = preferences.tab in PANELS ? preferences.tab : CHORDS;
    for (const button of buttons) button.classList.toggle("on", button.dataset.tab === tab);
    // Un fragment neuf à chaque dessin : ses écouteurs disparaissent avec lui.
    const holder = document.createElement("div");
    holder.append(PANELS[tab](editor, editorWindow));
    content.replaceChildren(holder);
  };
}
