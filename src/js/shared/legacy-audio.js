/** Pont vers l'ancien code : son et micro (js/legacy/02-reconnaissance.js, dictaphone). */
/* global RC, unlockAudio, audioPlayback, recAcquire, recRelease, micErr */

/** Prépare l'iPhone à jouer du son ; à appeler directement dans le geste de la personne. */
export function preparePlayback() {
  unlockAudio();
  audioPlayback();
}

/** Micro partagé avec la reconnaissance : `{ stream, ac: contexte audio, src: source }`. */
export const getRecorder = () => RC;
export const acquireMicrophone = () => recAcquire(true);
export const releaseMicrophone = () => recRelease(true);
export const describeMicrophoneError = (error) => micErr(error);
