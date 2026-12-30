/** Range un nouveau morceau dans le catalogue, sans créer de doublon. */
import { getTunes, normalizeTitle } from "../bridges/common.js";
import { getNotes } from "./music/abc-notes.js";

const UNKNOWN = "?";

/** Titre, tonalité et notes : deux morceaux de même signature sont le même. */
export function getSignature({ title, key, abc }) {
  return `${normalizeTitle(title)}${key}${getNotes(abc)}`;
}
export { getNotes };

export const findByTitle = (title) =>
  getTunes().find((tune) => normalizeTitle(tune.title) === normalizeTitle(title));

/**
 * Vrai si ce morceau du catalogue est celui de la fiche (js/features/databases/tunes.js). Le titre ne
 * suffit pas : des airs différents portent le même nom.
 */
export function isTuneOfRecord(tune, { tid, n: name, key, alts = [] }) {
  if (tune.tsid && tid != null) return String(tune.tsid) === String(tid);
  if (normalizeTitle(tune.title) !== name) return false;
  return (
    !tune.key || tune.key === UNKNOWN || [{ key }, ...alts].some((one) => one.key === tune.key)
  );
}

/** Vrai si `tune` est un morceau sans partition que `other` peut compléter. */
function canBeCompletedBy(tune, other) {
  if (tune.abc || normalizeTitle(tune.title) !== normalizeTitle(other.title)) return false;
  return [tune.rhythm, other.rhythm].includes(UNKNOWN) || tune.rhythm === other.rhythm;
}
/** Morceau du même titre, ajouté sans partition, que `tune` peut compléter. */
export const findWaitingTune = (tune) => getTunes().find((known) => canBeCompletedBy(known, tune));

/** Ajoute le morceau, ou complète celui qui attendait sa partition. Rend le morceau rangé. */
export function addOrComplete(tune, { isToLearn, isDraft }) {
  const waiting = findWaitingTune(tune);
  const stored = waiting ?? tune;
  if (waiting) complete(waiting, tune);
  else getTunes().push(tune);
  if (isToLearn) Object.assign(stored, { learn: true, lvl: 0 });
  if (isDraft) stored.draft = 1;
  return stored;
}

/** Titre du message qui suit un ajout. */
export function describeAddition({ isToLearn, isDraft }) {
  if (isDraft) return "📝 Ajouté en brouillon, à finir";
  return isToLearn ? "Morceau ajouté à apprendre" : "Morceau ajouté";
}

/** Donne à `tune` la partition de `source`. Son titre, ses notes et son niveau ne changent pas. */
export function complete(tune, source) {
  const { abc, key, parts, bars, src } = source;
  Object.assign(tune, { abc, key, parts, bars, src });
  if (source.rhythm !== UNKNOWN) tune.rhythm = source.rhythm;
  if (source.tsid) tune.tsid = source.tsid;
}
