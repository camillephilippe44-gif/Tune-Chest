/** Supprimer une grille d'un morceau, en mesures ou libre, avec « Annuler ». */
import { displayTitle, notify, saveData, toast } from "../../bridges/common.js";
import { offerUndo } from "../../bridges/grids.js";
import {
  hasFreeGrid,
  listFreeGrids,
  setFreeGridFavorite,
  setFreeGrids,
} from "../../shared/free-grids.js";
import { copyData } from "../../shared/lists.js";
import { openActionSheet } from "./action-sheet.js";
import { listGrids, setGrids } from "./model/tune-grids.js";

const UNDO_DURATION = 9000;

/**
 * `onChange(index)` : version à montrer ensuite, `null` s'il n'y en a plus. `onRestore` : après
 * « Annuler » ; par défaut, `onChange` avec la version retrouvée.
 */
export function deleteGrid(tune, index, onChange, onRestore = () => onChange(index)) {
  const grids = listGrids(tune);
  if (!grids.length) {
    notify("Pas de grille pour ce morceau.");
    return;
  }
  const title = displayTitle(tune.title);
  const remove = (keptGrids, message) => {
    const restore = keepCopy(tune);
    setGrids(tune, keptGrids);
    finish({ kept: keptGrids, index, message, onChange, restore, onRestore });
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
    detail: hasFreeGrid(tune)
      ? "Les grilles libres sont gardées."
      : "Le morceau n’aura plus de grille. Tu pourras en refaire une quand tu veux.",
    isDanger: true,
    action: () => remove([], `🗑 Grille de « ${title} » supprimée`),
  };
  openActionSheet(`Supprimer — ${title}`, hasVersions ? [deleteVersion, deleteAll] : [deleteAll]);
}

export function deleteFreeGrid(tune, index, onChange, onRestore) {
  const deleteSheet = {
    label: "🗑 Supprimer cette grille libre",
    detail: "Les autres grilles du morceau sont gardées.",
    isDanger: true,
    action() {
      const restore = keepCopy(tune);
      const kept = listFreeGrids(tune).filter((sheet, other) => other !== index);
      setFreeGrids(tune, kept);
      finish({ kept, index, message: "🗑 Grille libre supprimée", onChange, restore, onRestore });
    },
  };
  openActionSheet(`Supprimer — ${displayTitle(tune.title)}`, [deleteSheet]);
}

function finish({ kept, index, message, onChange, restore, onRestore }) {
  saveData();
  onChange(kept.length ? Math.max(0, index - 1) : null);
  const undo = () => {
    restore();
    saveData();
    onRestore();
    toast("↩️ Grille rétablie", "");
  };
  offerUndo(message, undo, UNDO_DURATION);
}

/** Rend la fonction qui remet les grilles telles qu'elles étaient. */
function keepCopy(tune) {
  const grids = copyData(listGrids(tune));
  const sheets = copyData(listFreeGrids(tune));
  const isFreeFavorite = Boolean(tune.zgf);
  return () => {
    setGrids(tune, grids);
    setFreeGrids(tune, sheets);
    setFreeGridFavorite(tune, isFreeFavorite);
  };
}
