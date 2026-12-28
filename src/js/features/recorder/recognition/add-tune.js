/** Range dans le catalogue un morceau reconnu, dans la tonalité choisie et sans doublon. */
import { addDatabaseTune } from "../../../bridges/search.js";
import {
  findTune,
  getTunes,
  normalizeTitle,
  toast,
  toastWarning,
} from "../../../bridges/common.js";
import { transposeAbc } from "../../../shared/music/transpose-abc.js";
import { createTransposedCopy } from "../../../shared/transposed-copy.js";
import { isSameTonic } from "./played-key.js";

/** Morceau du catalogue déjà dans cette tonalité, ou rien. `entry` : voir tune-pool.js. */
export function findOwnTune(entry, key = entry.key) {
  const { mine: ownId, db: record, title } = entry;
  const own = ownId && findTune(ownId);
  const isSameTune = (tune) =>
    (record?.tid != null && String(tune.tsid) === String(record.tid)) ||
    normalizeTitle(tune.title) === normalizeTitle(title);
  const candidates = [own, ...getTunes().filter(isSameTune)];
  return candidates.find((tune) => tune?.abc && isSameTonic(tune.key, key));
}

/** Partition du morceau dans une tonalité. Lance une erreur, à montrer, si c'est impossible. */
export function writeInKey({ abc, key: writtenKey }, key) {
  if (isSameTonic(writtenKey, key)) return abc;
  return transposeAbc(abc, { tonic: getTonic(key) }, writtenKey).abc;
}
const getTonic = (key) => key.split(" ")[0];

/**
 * Rend le morceau du catalogue ; il y est ajouté s'il n'y est pas encore dans cette tonalité.
 * `isToLearn` : le mettre dans « À apprendre ». Rend rien si sa partition est illisible.
 */
export function findOrAddTune(entry, { key = entry.key, isToLearn = false } = {}) {
  const known = findOwnTune(entry, key);
  if (!known) return addInKey(entry, key, isToLearn);
  if (isToLearn && !known.learn) {
    sendToLearn(known);
    toast("📚 À apprendre", known.title);
  }
  return known;
}

const sendToLearn = (tune) => Object.assign(tune, { learn: true, lvl: 0 });

function addInKey(entry, key, isToLearn) {
  const own = entry.mine && findTune(entry.mine);
  try {
    if (own) return addCopy(own, key, isToLearn);
    return entry.rec && addDatabaseTune({ ...entry.rec, abc: writeInKey(entry, key) }, isToLearn);
  } catch (error) {
    console.warn("addInKey", error);
    toastWarning("Transposition impossible : partition gardée telle quelle", entry.title);
    return own || addDatabaseTune(entry.rec, isToLearn);
  }
}

/** Mon morceau reste dans sa tonalité : la copie s'ajoute à côté. */
function addCopy(own, key, isToLearn) {
  const copy = createTransposedCopy(own, { tonic: getTonic(key) });
  if (isToLearn) sendToLearn(copy);
  getTunes().push(copy);
  toast("Morceau transposé ajouté", `${copy.title} · ${copy.key}`);
  return copy;
}
