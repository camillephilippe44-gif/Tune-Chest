/** Ce que l'écran Stockage demande au dictaphone et aux vidéos. */
import { app } from "./registry.js";
import { goToTab, rememberPlace } from "./common.js";

export const listRecordings = () => app.recorder.listRecordings();
/** Efface le son, et tout ce qui le concerne : reconnaissance, passages liés aux morceaux. */
export const eraseRecording = (id) => app.recorder.eraseRecording(id);
/** Bouton « Compresser les WAV », ou rien s'il n'y en a pas. */
export const createCompression = (recordings, onDone) =>
  app.recorder.createCompression(recordings, onDone);
export const listVideos = () => app.videos.list();
export const eraseVideo = (id) => app.videos.remove(id);

/** Montre le fichier dans son écran, déplié : l'écouter, le revoir ou l'envoyer avant d'effacer. */
export function openRecordingCard(recording) {
  rememberPlace();
  goToTab("dic");
  app.recorder.openRecording(recording);
}
export function openVideoCard(id) {
  rememberPlace();
  app.videos.unfold(id);
  goToTab("vid");
}
