/** Onglet « Mesures » : reprises, ajout et retrait de mesures, parties. */
import { notify } from "../../../../bridges/common.js";
import {
  EMPTY_REMOVED,
  removeBars,
  SAME_REMOVED,
  toggleRepeat,
  unfoldBlock,
} from "../../model/bar-edits.js";
import { BLOCK_SIZE, getBarsPerLine, getBlockOf, getRepeat } from "../../model/blocks.js";
import { selectBar } from "../../model/selection.js";
import { readStructure } from "../../model/structure.js";
import { render } from "../../templates.js";
import { restoreStructure } from "../status.js";
import { createPartNames } from "./part-names.js";

const REMOVED_MESSAGES = {
  [EMPTY_REMOVED]: "Les 8 mesures vides suivantes ont été supprimées.",
  [SAME_REMOVED]: "Les 8 mesures identiques suivantes ont été supprimées.",
};

export function createBarsPanel(editor) {
  const { grid, selection } = editor;
  const { current } = selection;
  const { content, refs } = render("bars-panel");
  mountRepeat(refs, editor);
  refs.restore.addEventListener("click", () => {
    const structure = readStructure(editor.tune.abc);
    if (structure) restoreStructure(editor, structure);
    else notify("Impossible de lire la structure de la partition.");
  });
  refs.add.addEventListener("click", () => {
    grid.m.push([]);
    selectBar(selection, grid.m.length - 1);
    editor.commit();
  });
  refs.remove.textContent = `✂︎ Enlever la mesure ${current + 1}`;
  refs.remove.addEventListener("click", () => {
    if (grid.m.length < 2) return;
    removeBars(grid, [current]);
    selectBar(selection, current);
    editor.commit();
  });
  refs.copyPrevious.addEventListener("click", () => {
    if (current > 0) editor.setBar([...grid.m[current - 1]]);
  });

  refs.barsPerLine.value = getBarsPerLine(grid);
  refs.barsPerLine.addEventListener("change", () => {
    grid.k = Number(refs.barsPerLine.value);
    editor.commit();
  });
  mountChoice(refs.partLength, grid, "pp", editor.commit);
  mountChoice(refs.partHalves, grid, "ps", editor.commit);
  refs.names.addEventListener("click", () => {
    editor.form = editor.form === "partNames" ? null : "partNames";
    editor.redraw();
  });
  if (editor.form === "partNames") refs.nameForm.append(createPartNames(editor));
  return content;
}

function mountRepeat({ repeat, unfold, unfoldHelp }, editor) {
  const { grid, selection } = editor;
  const block = getBlockOf(selection.current);
  const count = getRepeat(grid, block);
  repeat.textContent =
    count > 1 ? `Bloc ${block + 1} : ×${count} → ×1` : "↔ Jouer ce bloc de 8 mesures ×2";
  repeat.addEventListener("click", () => {
    const removed = toggleRepeat(grid, block);
    editor.commit();
    if (removed) notify(REMOVED_MESSAGES[removed]);
  });
  if (count < 2) {
    unfold.remove();
    unfoldHelp.remove();
  }
  unfold.addEventListener("click", () => {
    if (!unfoldBlock(grid, block)) {
      notify("Il faut un bloc complet de 8 mesures.");
      return;
    }
    selectBar(selection, (block + 1) * BLOCK_SIZE);
    editor.commit();
    editor.scrollToSelection();
    notify("La reprise est écrite dans la grille : change ses accords.");
  });
}

/** Réglage de la grille, retiré quand il est automatique. Les longueurs sont gardées en nombres. */
function mountChoice(select, grid, name, onChange) {
  select.value = grid[name] ?? "";
  select.addEventListener("change", () => {
    const { value } = select;
    if (value) grid[name] = Number(value) || value;
    else delete grid[name];
    onChange();
  });
}
