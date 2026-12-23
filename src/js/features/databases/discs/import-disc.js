/** Importe les morceaux d'un disque, et une suite par piste qui en a plusieurs. */
import { addOrComplete } from "../../../shared/catalog-tunes.js";
import { parseTune } from "../../../shared/legacy-tune.js";
import {
  getSets,
  getTunes,
  guessSetCategory,
  normalizeTitle,
  refreshNavigation,
  saveData,
} from "../../../shared/legacy.js";
import { groupTracks, nameTrackSet } from "./albums.js";

/**
 * `sessionTunes` : fiches de The Session par numéro. `onlyTrack` : une seule piste, sinon tout.
 * Rend `{ added, known, missing, sets }`, des nombres.
 */
export function importDisc(album, sessionTunes, { onlyTrack, isToLearn, withSets }) {
  const report = { added: 0, known: 0, missing: 0, sets: 0 };
  for (const [number, tracks] of groupTracks(album.tracks)) {
    if (onlyTrack !== undefined && number !== onlyTrack) continue;
    const ids = [];
    for (const { tuneId } of tracks) {
      const { tune, outcome } = importTune(sessionTunes.get(String(tuneId)), isToLearn);
      report[outcome] += 1;
      if (tune) ids.push(String(tune.id));
    }
    if (withSets && ids.length > 1 && addSet(nameTrackSet(album, number), ids)) report.sets += 1;
  }
  saveData();
  refreshNavigation();
  return report;
}

function importTune(record, isToLearn) {
  if (!record) return { outcome: "missing" };
  const known = findKnownTune(record);
  if (known) return { tune: known, outcome: "known" };
  const tune = parseTune(record.abc);
  if (!tune) return { outcome: "missing" };
  Object.assign(tune, { src: record.src, tsid: record.tid });
  return { tune: addOrComplete(tune, { isToLearn }), outcome: "added" };
}

function findKnownTune({ tid, title }) {
  const tunes = getTunes();
  return (
    tunes.find(({ tsid }) => String(tsid) === String(tid)) ||
    tunes.find((tune) => tune.abc && normalizeTitle(tune.title) === normalizeTitle(title))
  );
}

/** Rend `false` si la suite existe déjà. */
function addSet(name, ids) {
  if (getSets().some((set) => set.name === name)) return false;
  getSets().push({ name, ids, cat: guessSetCategory(ids), t: Date.now() });
  return true;
}
