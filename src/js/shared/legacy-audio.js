/** Pont vers l'ancien code : son et micro (js/legacy/01-base.js, js/features/tools/). */
/* global unlockAudio, audioPlayback, play, Microphone */
/* global CIN:writable */

/** Prépare l'iPhone à jouer du son ; à appeler directement dans le geste de la personne. */
export function preparePlayback() {
  unlockAudio();
  audioPlayback();
}

/** Autorise le son sur iPhone, sans changer la sortie audio. */
export const unlockSound = () => unlockAudio();

// Micro et échantillons, communs à toute l'appli (js/features/tools/)
export const openMicrophone = () => Microphone.open();
/** Éteint le micro sans le fermer, si plus personne ne s'en sert. */
export const idleMicrophone = () => Microphone.idle();
export const releaseMicrophone = () => Microphone.release();
export const hasMicrophoneStream = () => Microphone.hasStream();
/** Contexte audio du micro ouvert. */
export const getAudioContext = () => Microphone.getContext();
/** Volume capté, de 0 à 1. */
export const getMicrophoneLevel = () => Microphone.getLevel();
/** `listener(échantillons, débit)` reçoit chaque bloc capté. */
export const addMicrophoneListener = (listener) => Microphone.addListener(listener);
export const removeMicrophoneListener = (listener) => Microphone.removeListener(listener);
export const isMicrophoneUsed = () => Microphone.isUsed();
export const forgetMicrophoneSource = () => Microphone.forgetSource();
export const describeMicrophoneError = (error) => Microphone.describeError(error);
export const createResampler = (outputRate) => Microphone.createResampler(outputRate);
export const createWavBlob = (parts, sampleCount, sampleRate) =>
  Microphone.createWavBlob(parts, sampleCount, sampleRate);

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
