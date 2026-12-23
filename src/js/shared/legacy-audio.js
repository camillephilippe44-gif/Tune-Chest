/** Pont vers l'ancien code : son et micro (js/legacy/02-reconnaissance.js, dictaphone). */
/* global RC, unlockAudio, audioPlayback, recAcquire, recRelease, micErr, play */
/* global CIN:writable */

/** Prépare l'iPhone à jouer du son ; à appeler directement dans le geste de la personne. */
export function preparePlayback() {
  unlockAudio();
  audioPlayback();
}

/** Autorise le son sur iPhone, sans changer la sortie audio. */
export const unlockSound = () => unlockAudio();

/** Micro partagé avec la reconnaissance : `{ stream, ac: contexte audio, src: source }`. */
export const getRecorder = () => RC;
export const acquireMicrophone = () => recAcquire(true);
export const releaseMicrophone = () => recRelease(true);
export const describeMicrophoneError = (error) => micErr(error);

// Lecture des grilles
const SILENT_BAR = "X:1\nM:4/4\nL:1/8\nK:C\nz8|";

export const isGridPlaying = () => Boolean(document.querySelector('[data-pl="1"]'));

/** Retire le curseur de lecture posé sur la grille. */
export function releaseGridCursor() {
  try {
    window.GHK?.(-1);
  } catch (error) {
    console.warn("Curseur de la grille", error);
  }
  window.GHK = null;
}

/** Joue des notes ensemble, sans décompte. `notes` : liste de `[numéro MIDI, volume]`. */
export function playChord(notes, duration) {
  const countIn = CIN;
  CIN = 0;
  try {
    play([SILENT_BAR], null, 0, [{ s: 0, d: duration, c: notes }], 1);
  } catch (error) {
    console.warn("Accord impossible à jouer", error);
  } finally {
    CIN = countIn;
  }
}
