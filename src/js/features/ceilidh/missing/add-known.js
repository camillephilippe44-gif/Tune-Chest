/** Ajoute à Mes morceaux ceux que l'on connaît, et les met à leur place dans tous les programmes. */
import { displayTitle, findTune, refreshNavigation, saveData } from "../../../bridges/common.js";
import { readDatabaseTune } from "../../../bridges/search.js";
import { addOrComplete } from "../../../shared/catalog-tunes.js";
import { listAllTunes } from "../../../shared/ceilidh-tunes.js";
import { linkItems, listMissing } from "../model/missing-tunes.js";
import { listPrograms } from "../model/programs.js";
import { isSameTune } from "../model/repeats.js";
import { forgetAnswers, getAnswer } from "./answers.js";
import { findCandidates } from "./search.js";

export const isKnown = ({ id }) => getAnswer(id).known === true;

/** Rend le nombre de morceaux ajoutés. */
export async function addKnownTunes() {
  const chosen = [];
  for (const { id, ...line } of listMissing(listPrograms(), findTune).filter(isKnown)) {
    const { records, index } = await findCandidates({ id, ...line });
    if (records.length) chosen.push({ id, record: records[index] });
  }
  // La synchro a pu remplacer les programmes pendant la recherche.
  const lines = new Map(listMissing(listPrograms(), findTune).map((line) => [line.id, line]));
  const added = chosen.filter(({ id, record }) => lines.has(id) && add(lines.get(id), record));
  forgetAnswers(added.map(({ id }) => id));
  saveData();
  refreshNavigation();
  return added.length;
}

const findLine = (id) => listMissing(listPrograms(), findTune).find((line) => line.id === id);

/** Ajoute l'air choisi pour un seul titre. */
export function addOneTune(id, record) {
  const line = findLine(id);
  if (!line || !add(line, record)) return false;
  forgetAnswers([id]);
  saveData();
  refreshNavigation();
  return true;
}

/** Met un morceau que l'on vient d'écrire à la place de ce titre. */
export function placeTune(id, tune) {
  const line = findLine(id);
  tune.kl = true;
  if (line) linkItems(line.items, tune);
  saveData();
}

/** Un morceau que l'on a déjà sous un autre titre n'est pas ajouté deux fois. */
function add({ title, items }, record) {
  const tune = readDatabaseTune(record);
  if (!tune) return false;
  const owned = listAllTunes().find((other) => isSameTune(other, tune));
  const stored = owned || addOrComplete(tune, {});
  if (!owned) keepOwnTitle(stored, displayTitle(title));
  stored.kl = true;
  linkItems(items, stored);
  return true;
}

/** Le titre des programmes, celui que l'on reconnaît ; celui de la base reste cherchable (`ot`). */
export function keepOwnTitle(tune, title) {
  if (tune.title === title) return;
  tune.ot = tune.title;
  tune.title = title;
  tune.abc = tune.abc.replace(/^T:.*$/m, () => `T:${title}`);
}
