/**
 * Liens entre un enregistrement et les morceaux qu'on y entend. Ils sont écrits des deux côtés :
 * `recording.links` (`{ a: début, b: fin, k, tid: morceau, title, who }`) et `tune.recs`
 * (`{ d: enregistrement, a, b }`).
 */
import { addDatabaseTune } from "../../../shared/legacy-search.js";
import { findTune, getTunes, normalizeTitle, saveData } from "../../../shared/legacy.js";
import { saveRecording } from "../storage/recordings.js";
import { nameWithTitles } from "./names.js";
import { markReviewed } from "./scan-store.js";

/** Rend `true` si des morceaux étaient liés à cet enregistrement. */
export function removeRecordingFromTunes(recordingId) {
  let hasChanged = false;
  for (const tune of getTunes()) {
    const kept = tune.recs?.filter(({ d: id }) => id !== recordingId);
    if (!tune.recs || kept.length === tune.recs.length) continue;
    hasChanged = true;
    if (kept.length) tune.recs = kept;
    else delete tune.recs;
  }
  return hasChanged;
}

const addPassage = (tune, { d, a, b }) => (tune.recs = [...(tune.recs || []), { d, a, b }]);

/** Remplace tous les liens de l'enregistrement, et garde le nom donné. */
export async function setLinks(recording, links, name) {
  removeRecordingFromTunes(recording.id);
  for (const link of links) {
    const tune = findTune(link.tid);
    if (tune) addPassage(tune, { ...link, d: recording.id });
  }
  saveData();
  Object.assign(recording, { links, name: name || recording.name });
  await saveRecording(recording);
  markReviewed(recording.id);
}

/** Lie tout l'enregistrement à un morceau dont on connaît le nom, sans reconnaissance. */
export async function linkWholeRecording(recording, tune, databaseKey) {
  const passage = { a: 0, b: Math.round((recording.dur || 0) * 10) / 10 };
  const others = (recording.links || []).filter(({ tid }) => tid !== tune.id);
  const link = { ...passage, k: databaseKey, tid: tune.id, title: tune.title };
  recording.links = [...others, link];
  tune.recs = (tune.recs || []).filter(({ d: id }) => id !== recording.id);
  addPassage(tune, { ...passage, d: recording.id });
  saveData();
  const titles = recording.links.map(({ title }) => title);
  recording.name = nameWithTitles(recording.name, titles);
  await saveRecording(recording);
  markReviewed(recording.id);
}

/**
 * Morceau du catalogue pour un résultat de recherche ; il y est ajouté s'il vient d'une base.
 * Rend rien si sa partition est illisible.
 */
export function findOrAddTune({ mine: tuneId, rec: record, title }) {
  const known = tuneId ? findTune(tuneId) : null;
  if (known || !record) return known;
  addDatabaseTune(record, true);
  const isSameRecord = ({ tsid }) => record.tid != null && String(tsid) === String(record.tid);
  const isSameTitle = (tune) => normalizeTitle(tune.title) === normalizeTitle(title);
  return getTunes().find(isSameRecord) || getTunes().find(isSameTitle);
}
