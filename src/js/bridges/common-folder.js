/** Dossier commun aux trois applis (js/features/common-folder/) : ce qu'il demande aux écrans. */
import { app } from "./registry.js";

/** Sons et vidéos gardés ici : `[{ id, name, size, mime, extension, blob }]`. */
export async function listMedia() {
  const [recordings, videos] = await Promise.all([
    app.recorder.listForFolder(),
    app.videos.listForFolder(),
  ]);
  return [...recordings, ...videos];
}
/** Un fichier déposé à la main dans le dossier est reconnu à sa taille, à l'octet près. */
export const hasFileOfSize = async (size) => (await listMedia()).some((one) => one.size === size);

/** `id` et `name` lus dans le nom du fichier. Rendent ce qui a été ajouté, ou rien. */
export const restoreRecording = (file, identity) => app.recorder.restoreFile(file, identity);
export const restoreVideo = (file, identity) => app.videos.restoreFile(file, identity);

/** Bouton pour le dictaphone et les vidéos ; vide s'il ne sert à rien sur cet appareil. */
export const createFolderButton = (onDone) => app.createFolderButton(onDone);
