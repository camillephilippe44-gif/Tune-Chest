/** Au-dessus de la grille : proposition automatique à garder ou non, et nombre de mesures anormal. */
import { stopPlayback, toast } from "../../../bridges/common.js";
import {
  applyStructure,
  countPlayedBars,
  fitsStructure,
  readStructure,
} from "../model/structure.js";
import { AUTOMATIC, getOrigin, isFilled, KEPT, RETOUCHED } from "../model/tune-grids.js";
import { render } from "../templates.js";

export function drawStatus({ status, warning }, editor) {
  status.replaceChildren(...createStatus(editor));
  warning.replaceChildren(...createWarning(editor));
}

function createStatus(editor) {
  const { grid } = editor;
  const origin = getOrigin(grid);
  if (origin === RETOUCHED) return [render("retouched-status").content];
  if (origin === KEPT) {
    const { content, refs } = render("kept-status");
    refs.cancel.addEventListener("click", () => {
      delete grid.ok;
      editor.commit();
    });
    return [content];
  }
  if (origin !== AUTOMATIC) return [];
  const { content, refs } = render("automatic-status");
  refs.keep.addEventListener("click", () => {
    grid.ok = 1;
    editor.commit();
    const detail = grid.priv ? "" : "Elle est maintenant visible par les autres musiciens";
    toast("✔ Grille gardée", detail);
  });
  refs.again.addEventListener("click", editor.openAutomatic);
  refs.refuse.addEventListener("click", () => {
    stopPlayback();
    editor.refuseProposal();
  });
  return [content];
}

function createWarning(editor) {
  const { tune, grid } = editor;
  const structure = readStructure(tune.abc);
  if (!structure || !isFilled(grid) || fitsStructure(grid, structure)) return [];
  const { content, refs } = render("structure-warning");
  const played = countPlayedBars(grid.m.length, grid.rep);
  const wanted = countPlayedBars(structure.barCount, structure.repeats);
  refs.message.textContent = `⚠ Cette grille joue ${played} mesures, le morceau en a ${wanted}.`;
  refs.fix.addEventListener("click", () => restoreStructure(editor, structure));
  return [content];
}

export function restoreStructure(editor, structure) {
  const { barCount, repeats } = structure;
  applyStructure(editor.grid, structure);
  editor.commit();
  const detail = `${barCount} mesures${repeats ? " · parties reprises ×2" : ""} — ↶ pour annuler`;
  toast("↺ Structure du morceau", detail);
}
