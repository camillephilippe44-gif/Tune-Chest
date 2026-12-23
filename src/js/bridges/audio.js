/** Son et micro (js/shared/playback/, js/features/tools/). */
import { app } from "./registry.js";
import { followPlayback, getFollower, play } from "../shared/playback/player.js";
import { getCountIn, setCountIn } from "../shared/playback/settings.js";
import { unlockSound } from "../shared/playback/unlock-sound.js";

/** Prépare l'iPhone à jouer du son ; à appeler directement dans le geste de la personne. */
export function preparePlayback() {
  unlockSound();
  app.preparePlaybackSession();
}

/** Autorise le son sur iPhone, sans changer la sortie audio. */
export { unlockSound };

// Micro et échantillons, communs à toute l'appli (js/features/tools/)
export const openMicrophone = () => app.microphone.open();
/** Éteint le micro sans le fermer, si plus personne ne s'en sert. */
export const idleMicrophone = () => app.microphone.idle();
/** `true` pendant un enregistrement : garde le micro si l'écran se verrouille. */
export const keepMicrophoneOpen = (isKept) => app.microphone.keepOpen(isKept);
export const releaseMicrophone = () => app.microphone.release();
/** Ferme tout et rouvre le micro, après une interruption. */
export const restartMicrophone = () => app.microphone.restart();
export const hasMicrophoneStream = () => app.microphone.hasStream();
/** Contexte audio du micro ouvert. */
export const getAudioContext = () => app.microphone.getContext();
/** Volume capté, de 0 à 1. */
export const getMicrophoneLevel = () => app.microphone.getLevel();
/** `listener(échantillons, débit)` reçoit chaque bloc capté. */
export const addMicrophoneListener = (listener) => app.microphone.addListener(listener);
export const removeMicrophoneListener = (listener) => app.microphone.removeListener(listener);
export const isMicrophoneUsed = () => app.microphone.isUsed();
export const forgetMicrophoneSource = () => app.microphone.forgetSource();
export const describeMicrophoneError = (error) => app.microphone.describeError(error);
export const createResampler = (outputRate) => app.microphone.createResampler(outputRate);
export const createWavBlob = (parts, sampleCount, sampleRate) =>
  app.microphone.createWavBlob(parts, sampleCount, sampleRate);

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
