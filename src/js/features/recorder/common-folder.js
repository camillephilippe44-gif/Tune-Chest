/** Le dictaphone et le dossier commun aux trois applis (js/features/common-folder/). */
import { findCard, findCardOfFile, restoreFromCard } from "./devices/shared-cards.js";
import { getFileExtension } from "./format.js";
import { createRecording } from "./import-file.js";
import { listRecordings, saveRecording, saveUnchanged } from "./storage/recordings.js";

/** `[{ id, name, size, mime, extension, blob }]` */
export async function listForFolder() {
  const recordings = await listRecordings();
  return recordings.map((recording) => {
    const { id, name = "", mime, blob } = recording;
    return { id, name, mime, blob, size: blob.size, extension: getFileExtension(recording) };
  });
}

/**
 * Garde un fichier du dossier, avec son nom, sa date et ses morceaux si le compte a sa fiche. Rend
 * l'enregistrement, ou rien si le fichier n'est pas un son lisible.
 */
export async function restoreFile(file, { id, name }) {
  const card = id ? findCard(id) : findCardOfFile(file);
  if (card) {
    const blob = new Blob([await file.arrayBuffer()], { type: card.mime || file.type });
    const recording = restoreFromCard(card, blob);
    await saveUnchanged(recording);
    return recording;
  }
  const recording = await createRecording(file);
  if (!recording) return null;
  if (name) recording.name = name;
  // Le numéro est aussi la date de l'enregistrement.
  if (id) Object.assign(recording, { id, t: Number(id) });
  await saveRecording(recording);
  return recording;
}
