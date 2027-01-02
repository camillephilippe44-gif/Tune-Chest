/** Suppression d'un ou plusieurs morceaux, retirés aussi des suites. */
import {
  changeSetTunes,
  confirmAction,
  getData,
  getSets,
  getTunes,
  saveData,
} from "../../bridges/common.js";
import { dropFromCeilidhs, isInCeilidhs } from "../../bridges/ceilidh.js";
import { declareDeletions } from "../../bridges/tune.js";
import {
  findCeilidhOnlyTune,
  forgetCeilidhOnly,
  isCeilidhOnly,
} from "../../shared/ceilidh-tunes.js";
import { keepTunesOfSetsToLearn } from "../../shared/sets-to-learn.js";
import { saveAndRedraw } from "./redraw.js";
import { setOpenTuneId } from "./state.js";

export const removeTune = (id) => removeTunes([id]);

export function removeTunes(ids) {
  const ceilidhOnly = ids.map(findCeilidhOnlyTune).filter(Boolean);
  for (const tune of ceilidhOnly) {
    forgetCeilidhOnly(tune);
    dropFromCeilidhs(tune.id);
  }
  const known = ceilidhOnly.map(({ id }) => String(id));
  const removed = new Set(ids.map(String).filter((id) => !known.includes(id)));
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
  if (!(await confirmAction(getQuestion(tune)))) return;
  removeTune(tune.id);
  setOpenTuneId(null);
  saveAndRedraw();
}

function getQuestion(tune) {
  if (!isCeilidhOnly(tune)) {
    const warning = "Il sera aussi retiré de toutes les suites.";
    return `Supprimer le morceau « ${tune.title} » ? ${warning}`;
  }
  return isInCeilidhs(tune.id)
    ? "Supprimer ce morceau ? Il sera aussi retiré de tes programmes."
    : "Supprimer ce morceau ? Il n’est que dans Céilí.";
}
