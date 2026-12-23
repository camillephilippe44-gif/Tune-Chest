/** Suppression d'un ou plusieurs morceaux, retirés aussi des suites. */
import { confirmAction, getData, getSets, getTunes, saveData } from "../../shared/legacy.js";
import { setOpenTuneId } from "../../shared/legacy-catalog.js";
import { declareDeletions } from "../../shared/legacy-tune.js";
import { saveAndRedraw } from "./redraw.js";

export const removeTune = (id) => removeTunes([id]);

export function removeTunes(ids) {
  const removed = new Set(ids.map(String));
  const isKept = (id) => !removed.has(String(id));
  declareDeletions(removed.size);
  getData().tunes = getTunes().filter(({ id }) => isKept(id));
  for (const set of getSets()) set.ids = set.ids.filter(isKept);
  saveData();
}

export async function askToRemove(tune) {
  const warning = "Il sera aussi retiré de toutes les suites.";
  const question = `Supprimer le morceau « ${tune.title} » ? ${warning}`;
  if (!(await confirmAction(question))) return;
  removeTune(tune.id);
  setOpenTuneId(null);
  saveAndRedraw();
}
