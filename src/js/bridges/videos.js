/** Vidéos de cours (js/features/videos/) : ce qu'elles prêtent, puis ce qu'elles demandent. */
import { app } from "./registry.js";
import { stopPlayback } from "./common.js";

/** Vidéos jointes à un cours, avec le bouton pour filmer. */
export const createLessonVideos = (lessonId) => app.videos.createLessonVideos(lessonId);

export { releaseMicrophone } from "./audio.js";
/** `[{ value, label }]` : tous mes cours, donnés ou reçus, du plus récent au plus ancien. */
export const listLessons = () => app.listLessonChoices();
/** Ouvre une adresse dans l'appli du site, ou dans le navigateur. */
export const openSiteLink = (url) => app.openSiteLink(url);
export { openActionSheet } from "./songs.js";
/** Le dictaphone ou la reconnaissance se sert du micro. */
export const isSoundRecording = () =>
  Boolean(app.recorder.isRecording() || app.recognition.isRecording());
/** Rien ne doit jouer pendant qu'on filme. */
export function stopSounds() {
  stopPlayback();
  app.recorder.pause();
}
