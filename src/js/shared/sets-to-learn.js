/**
 * Suites d'autres musiciens mises dans « À apprendre » : `lsets` dans le catalogue, à part de
 * `sets`. Elles n'entrent dans Mes suites que si la personne le décide, et personne ne les voit.
 * Même forme qu'une suite ; `from` : de qui elle vient, `ids` : mes propres morceaux.
 */
import { addTuneContexts, getData, getSets, saveData } from "../bridges/common.js";

export const listSetsToLearn = () => getData().lsets || [];

/** À enregistrer ensuite. */
export function addSetToLearn(set) {
  getData().lsets = [...listSetsToLearn(), set];
}

function forget(set) {
  getData().lsets = listSetsToLearn().filter((other) => other !== set);
}

/** Ses morceaux restent où ils sont. */
export function removeSetToLearn(set) {
  forget(set);
  saveData();
}

export function moveToOwnSets(set) {
  forget(set);
  getSets().push(set);
  addTuneContexts(set);
  saveData();
}

/** Des morceaux supprimés quittent ces suites ; une suite vide disparaît. */
export function keepTunesOfSetsToLearn(isKept) {
  if (!listSetsToLearn().length) return;
  for (const set of listSetsToLearn()) set.ids = set.ids.filter(isKept);
  getData().lsets = listSetsToLearn().filter(({ ids }) => ids.length);
}
