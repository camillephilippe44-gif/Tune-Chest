/** Supprimer une version ou toute la grille d'un morceau, avec « Annuler ». */
import { displayTitle, notify, saveData, toast } from "../../shared/legacy.js";
import { offerUndo } from "../../shared/legacy-grids.js";
import { copyData } from "../../shared/lists.js";
import { openActionSheet } from "./action-sheet.js";
import { listGrids, setGrids } from "./model/tune-grids.js";

const UNDO_DURATION = 9000;

/** `onChange(index)` : version à montrer ensuite, `null` s'il n'y en a plus. Aussi après « Annuler ». */
export function deleteGrid(tune, index, onChange) {
  const grids = listGrids(tune);
  if (!grids.length) {
    notify("Pas de grille pour ce morceau.");
    return;
  }
  const title = displayTitle(tune.title);
  const backup = copyData(grids);
  const remove = (keptGrids, message) => {
    setGrids(tune, keptGrids);
    saveData();
    onChange(keptGrids.length ? Math.max(0, index - 1) : null);
    offerUndo(message, () => restore(tune, backup, () => onChange(index)), UNDO_DURATION);
  };

  const hasVersions = grids.length > 1;
  const deleteVersion = {
    label: `🗑 Supprimer cette version (n° ${index + 1})`,
    detail: "Les autres versions sont gardées.",
    isDanger: true,
    action: () => {
      const others = grids.filter((grid, other) => other !== index);
      remove(others, `🗑 Version ${index + 1} supprimée`);
    },
  };
  const deleteAll = {
    label: `🗑 Supprimer toute la grille${hasVersions ? ` (${grids.length} versions)` : ""}`,
    detail: "Le morceau n’aura plus de grille. Tu pourras en refaire une quand tu veux.",
    isDanger: true,
    action: () => remove([], `🗑 Grille de « ${title} » supprimée`),
  };
  openActionSheet(`Supprimer — ${title}`, hasVersions ? [deleteVersion, deleteAll] : [deleteAll]);
}

function restore(tune, grids, onRestored) {
  setGrids(tune, grids);
  saveData();
  onRestored();
  toast("↩️ Grille rétablie", "");
}
