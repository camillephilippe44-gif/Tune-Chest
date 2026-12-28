/** Suppression d'un ou plusieurs morceaux, retirés aussi des suites. */
import {
  changeSetTunes,
  confirmAction,
  getData,
  getSets,
  getTunes,
  saveData,
} from "../../bridges/common.js";
import { declareDeletions } from "../../bridges/tune.js";
import { keepTunesOfSetsToLearn } from "../../shared/sets-to-learn.js";
import { saveAndRedraw } from "./redraw.js";
import { setOpenTuneId } from "./state.js";

export const removeTune = (id) => removeTunes([id]);

export function removeTunes(ids) {
  const removed = new Set(ids.map(String));
  const isKept = (id) => !removed.has(String(id));
  declareDeletions(removed.size);
  // Les suites d'abord : leur nom se refait avec les titres.
  for (const set of getSets()) {
    if (!set.ids.every(isKept)) changeSetTunes(set, set.ids.filter(isKept));
  }
  keepTunesOfSetsToLearn(isKept);
  getData().tunes = getTunes().filter(({ id }) => isKept(id));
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
