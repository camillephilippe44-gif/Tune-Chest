/** Onglets Suites et Nouvelle suite : éditeur, filtres et liste. */
import { countSets, getActiveTab, showScreen, stopPlayback } from "../../bridges/common.js";
import { getDraft, isEditingSet } from "./draft.js";
import { createEditor } from "./editor.js";
import { fillFilters } from "./filter-panel.js";
import { fillImport } from "./import-panel.js";
import { drawList, isEditedInList } from "./list.js";
import { fillSelectButton } from "./selection.js";
import { render } from "./templates.js";

const FOCUS_DELAY = 50;
let isCreating = false;

export function drawSets() {
  const { content, refs } = render("screen");
  fillEditor(refs);
  fillFilters(refs);
  const count = countSets();
  refs.count.textContent = `${count} suite${count > 1 ? "s" : ""}`;
  fillSelectButton(refs.select);
  fillImport(refs);
  refs.stop.addEventListener("click", stopPlayback);
  showScreen(content);
  drawList();
}

/**
 * Nouvelle suite : l'éditeur, en haut, reste ouvert tant qu'elle est commencée. Une suite modifiée a
 * le sien sous sa carte (list.js).
 */
function fillEditor({ create, editor }) {
  if (isEditedInList()) {
    isCreating = false;
    create.remove();
    editor.remove();
    return;
  }
  const isOpen =
    getActiveTab() === "newset" || isCreating || isEditingSet() || getDraft().ids.length > 0;
  if (!isOpen) {
    editor.remove();
    create.addEventListener("click", () => {
      isCreating = true;
      drawSets();
      setTimeout(() => document.getElementById("sq")?.focus(), FOCUS_DELAY);
    });
    return;
  }
  create.remove();
  const close = () => {
    isCreating = false;
    drawSets();
  };
  editor.replaceWith(createEditor({ onClose: close }));
}
