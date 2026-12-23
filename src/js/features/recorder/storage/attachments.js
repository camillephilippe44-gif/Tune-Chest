/**
 * Enregistrements joints à une fiche. Clés : `z:` set d'un groupe, `g:` chanson, `t:` morceau,
 * `s:` suite, `u:` lien.
 */
import { listRecordingsSafely, onRecordingsChange } from "./recordings.js";

const WARM_UP_DELAY_MS = 4000;

let byKey = null;
let loading = null;

onRecordingsChange(() => {
  byKey = null;
});

/** Lit la liste d'avance : au toucher, le son peut alors partir tout de suite (exigé par Safari). */
export const warmUpAttachments = () => setTimeout(loadAttachments, WARM_UP_DELAY_MS);

function loadAttachments() {
  if (byKey) return Promise.resolve(byKey);
  loading ??= listRecordingsSafely().then((recordings) => {
    byKey = groupByKey(recordings);
    loading = null;
    return byKey;
  });
  return loading;
}

function groupByKey(recordings) {
  const groups = new Map();
  for (const recording of recordings) {
    for (const key of recording.att || []) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(recording);
    }
  }
  return groups;
}

export const listAttachments = async (key) => (await loadAttachments()).get(key) || [];

/** Premier fichier joint : tout de suite si la liste est lue, sinon une promesse. */
export function findAttachment(key) {
  if (byKey) return byKey.get(key)?.[0];
  return listAttachments(key).then(([recording]) => recording);
}
