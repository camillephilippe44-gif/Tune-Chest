/** Bas de l'écran pendant l'écriture au stylet : la barre, puis les accords à toucher, repliés. */
import { createWritingBar } from "../../../shared/ink/writing-bar.js";
import { listBars } from "../elements.js";
import { createBarPanel } from "./bar-panel.js";

export function createWritingPanel(editor, refresh) {
  const { state } = editor;
  const { writing } = state;
  const bar = createWritingBar(writing, () => {
    if (!writing.isFolded) chooseBar();
    refresh();
  });
  const hasBar = state.selection?.barIndex != null;
  const panel = !writing.isFolded && hasBar ? createBarPanel(editor) : createEmptyPanel();
  panel.prepend(bar);
  return panel;

  /** Les accords à toucher vont dans une mesure : la première, si aucune n'est choisie. */
  function chooseBar() {
    if (state.selection?.barIndex != null) return;
    const [first] = listBars(editor.getElements());
    if (!first) return;
    const { elementId, barIndex } = first;
    editor.select({ elementId, barIndex, part: 0 });
  }
}

function createEmptyPanel() {
  const panel = document.createElement("div");
  panel.className = "tool-panel";
  return panel;
}
