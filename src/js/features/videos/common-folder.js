/** Les vidéos, pour le dossier commun aux trois applis (js/features/common-folder/). */
import { getVideoExtension } from "../../shared/media-format.js";
import { listVideos, readFilm } from "./storage.js";

/** `[{ id, name, size, mime, extension, blob }]` ; une fiche sans film est sautée. */
export async function listForFolder() {
  const items = [];
  for (const { id, name, mime } of await listVideos()) {
    const blob = await readFilm(id);
    if (blob)
      items.push({ id, name, mime, blob, size: blob.size, extension: getVideoExtension(mime) });
  }
  return items;
}
