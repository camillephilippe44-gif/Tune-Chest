/** Ajouter les grilles d'un autre musicien à mon morceau du même titre. */
import { getGrids, gridKey, notify, saveData, setGrids, toast } from "../../../shared/legacy.js";
import { isFilledGrid } from "../../../shared/legacy-musicians.js";
import { copyData } from "../../../shared/lists.js";
import { findKnownTune, indexOwnTunes } from "../catalogue/own-tunes.js";

/** `owner` : nom gardé sur les grilles ajoutées. Mes grilles restent les premières. */
export function importGrids(tune, { owner, onDone }) {
  const ownTune = findKnownTune(indexOwnTunes(), tune);
  if (!ownTune) return;
  const ownGrids = getGrids(ownTune);
  const known = new Set(ownGrids.map(gridKey));
  const added = getGrids(tune)
    .filter((grid) => isFilledGrid(grid) && !known.has(gridKey(grid)))
    .map((grid) => ({ ...copyData(grid), from: owner }));
  if (!added.length) {
    const grids = getGrids(tune).length > 1 ? "ces grilles" : "cette grille";
    notify(`Tu as déjà ${grids} sur « ${ownTune.title} ».`);
    return;
  }
  setGrids(ownTune, [...ownGrids, ...added]);
  saveData();
  toast(
    `🎸 ${added.length > 1 ? `${added.length} grilles ajoutées` : "Grille ajoutée"}`,
    ownGrids.length
      ? `En grille alternative sur « ${ownTune.title} » (grille de ${owner})`
      : `« ${ownTune.title} » a maintenant une grille`,
  );
  onDone();
}
