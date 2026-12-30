/**
 * Enregistrements : `{ id, t: date, dur: secondes, name, blob: son, mime, u: dernier changement,
 * links: morceaux reconnus, att: fiches où il est joint, imp: 1 si le fichier vient d'ailleurs… }`.
 *
 * `sp` : où il est rangé (place-of.js) ;
 * `ctx`, `where`, `who`, `note` : infos écrites par la personne ; `lat`, `lon` : lieu.
 * `pk`, `pkx` : forme d'onde gardée par les anciennes versions (voir peaks-store.js) ;
 * `bak` : son d'avant la coupe, pour l'annuler.
 */
import { shareCard, unshareCard } from "../devices/shared-cards.js";
import { readAll, remove, write } from "./database.js";
import { forgetPeaks } from "./peaks-store.js";

const listeners = new Set();
/** Appelle `listener` à chaque enregistrement ajouté, changé ou supprimé. */
export const onRecordingsChange = (listener) => listeners.add(listener);
function notifyListeners() {
  for (const listener of listeners) listener();
}

/** Du plus récent au plus ancien. */
export async function listRecordings() {
  const recordings = await readAll();
  return recordings.sort((a, b) => b.t - a.t);
}

/** Liste vide si la base est illisible. */
export async function listRecordingsSafely() {
  try {
    return await listRecordings();
  } catch (error) {
    console.warn("Enregistrements illisibles", error);
    return [];
  }
}

export async function findRecording(id) {
  const recordings = await listRecordings();
  return recordings.find((recording) => recording.id === id);
}

/** Écrit un détail propre à cet appareil (sauvegarde d'une coupe…), sans le partager. */
export async function storeLocally(recording) {
  notifyListeners();
  await write(recording);
}

/** Écrit l'enregistrement et met à jour sa fiche sur les autres appareils. */
export async function saveRecording(recording) {
  recording.u = Date.now();
  await saveUnchanged(recording);
}

/** Comme `saveRecording`, quand seul le son change de format : la date de changement reste. */
export async function saveUnchanged(recording) {
  await storeLocally(recording);
  shareCard(recording);
}

export async function deleteRecording(id) {
  notifyListeners();
  await remove(id);
  await forgetPeaks(id).catch((error) => console.warn("Forme d'onde non effacée", error));
  unshareCard(id);
}
