/** Pont vers l'ancien code : son et micro (js/shared/playback/, js/features/tools/). */
/* global audioPlayback, Microphone */
import { followPlayback, getFollower, play } from "./playback/player.js";
import { getCountIn, setCountIn } from "./playback/settings.js";
import { unlockSound } from "./playback/unlock-sound.js";

/** Prépare l'iPhone à jouer du son ; à appeler directement dans le geste de la personne. */
export function preparePlayback() {
  unlockSound();
  audioPlayback();
}

/** Autorise le son sur iPhone, sans changer la sortie audio. */
export { unlockSound };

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
    getFollower()?.(-1);
  } catch (error) {
    console.warn("Curseur de la grille", error);
  }
  followPlayback(null);
}

/** Joue des notes ensemble, sans décompte. `notes` : liste de `[numéro MIDI, volume]`. */
export function playChord(notes, duration) {
  const countIn = getCountIn();
  setCountIn(0);
  try {
    play({ scores: [SILENT_BAR], chords: [{ s: 0, d: duration, c: notes }] });
  } catch (error) {
    console.warn("Accord impossible à jouer", error);
  } finally {
    setCountIn(countIn);
  }
}
