/** Range un nouveau morceau dans le catalogue, sans créer de doublon. */
import { getTunes, normalizeTitle } from "../../shared/legacy.js";
import { canBeCompletedBy } from "../../shared/legacy-search.js";

/** Titre, tonalité et notes : deux morceaux de même signature sont le même. */
export function getSignature({ title, key, abc }) {
  const notes = abc.replace(/^[XI]:.*$/gm, "").replace(/\s+/g, "");
  return normalizeTitle(title) + key + notes;
}

export const findByTitle = (title) =>
  getTunes().find((tune) => normalizeTitle(tune.title) === normalizeTitle(title));

/** Morceau du même titre, ajouté sans partition, que `tune` peut compléter. */
export const findWaitingTune = (tune) => getTunes().find((known) => canBeCompletedBy(known, tune));

/** Ajoute le morceau, ou complète celui qui attendait sa partition. Rend le morceau rangé. */
export function addOrComplete(tune, { isToLearn }) {
  const waiting = findWaitingTune(tune);
  const stored = waiting ?? tune;
  if (waiting) complete(waiting, tune);
  else getTunes().push(tune);
  if (isToLearn) Object.assign(stored, { learn: true, lvl: 0 });
  return stored;
}

/** Donne à `tune` la partition de `source`. Son titre, ses notes et son niveau ne changent pas. */
export function complete(tune, source) {
  const { abc, key, parts, bars, src } = source;
  Object.assign(tune, { abc, key, parts, bars, src });
  if (source.rhythm !== "?") tune.rhythm = source.rhythm;
  if (source.tsid) tune.tsid = source.tsid;
}
