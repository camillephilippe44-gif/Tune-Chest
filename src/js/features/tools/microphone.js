/**
 * Micro : un seul flux et un seul contexte audio pour toute l'appli (accordeur, dictaphone,
 * reconnaissance). Les échantillons sont lus directement : MediaRecorder se bloque sur iPhone.
 */
import { acquireMicrophone, getRecorder, releaseMicrophone } from "../../shared/legacy-audio.js";

const BLOCK_SIZE = 4096;
const LEVEL_SAMPLES = 1024;
const UNMUTE_DELAY_MS = 1200;

/** Fonctions qui reçoivent chaque bloc : `(échantillons, débit)`. */
const listeners = new Set();
let streamId = null;
let analyser = null;
let processor = null;

export const addMicrophoneListener = (listener) => listeners.add(listener);
export const removeMicrophoneListener = (listener) => listeners.delete(listener);
export const hasMicrophoneListeners = () => listeners.size > 0;

/** L'accordeur lit le micro sans écouter les blocs : il se déclare ici quand il tourne. */
let isTunerRunning = false;
export function setTunerRunning(isRunning) {
  isTunerRunning = isRunning;
}
export const isMicrophoneUsed = () => isTunerRunning || hasMicrophoneListeners();

const getTracks = () => getRecorder().stream?.getAudioTracks() ?? [];
const isLive = (track) => track.readyState === "live";
const isReady = () => getTracks().some((track) => isLive(track) && !track.muted);

/** Ouvre le micro, ou le réveille s'il est déjà ouvert. Échoue si la personne le refuse. */
export async function openMicrophone() {
  allowRecording();
  const recorder = getRecorder();
  if (!recorder.ac || recorder.ac.state === "closed") {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    recorder.ac = new AudioContext();
  }
  // Sans attendre : l'iPhone n'accepte cet appel que dans le geste de la personne.
  const resumed = recorder.ac.resume().catch(() => {});
  if (!isReady() && getTracks().some(isLive)) await waitForUnmute();
  if (!isReady()) await acquireMicrophone();
  await resumed;
  if (recorder.ac.state !== "running") await recorder.ac.resume().catch(() => {});

  setTracksEnabled(true);
  if (streamId !== recorder.stream.id || !processor) connect(recorder);
  return recorder.stream;
}

function allowRecording() {
  try {
    const session = navigator.audioSession;
    if (session && session.type !== "play-and-record") session.type = "play-and-record";
  } catch (error) {
    console.warn("Session audio", error);
  }
}

/** Après une interruption (appel…), l'iPhone rend parfois le micro tout seul. */
function waitForUnmute() {
  const [track] = getTracks();
  if (!track?.muted) return Promise.resolve();
  return new Promise((resolve) => {
    setTimeout(resolve, UNMUTE_DELAY_MS);
    track.addEventListener("unmute", resolve, { once: true });
  });
}

function connect(recorder) {
  disconnect(recorder);
  const context = recorder.ac;
  recorder.src = context.createMediaStreamSource(recorder.stream);
  analyser = context.createAnalyser();
  analyser.fftSize = BLOCK_SIZE;
  processor = context.createScriptProcessor(BLOCK_SIZE, 1, 1);
  processor.onaudioprocess = ({ inputBuffer }) => {
    const samples = inputBuffer.getChannelData(0);
    for (const listener of listeners) notifyListener(listener, samples, inputBuffer.sampleRate);
  };
  // Le traitement ne tourne que s'il est relié à la sortie : on l'y relie, volume à zéro.
  const silence = context.createGain();
  silence.gain.value = 0;
  recorder.src.connect(analyser);
  recorder.src.connect(processor);
  processor.connect(silence);
  silence.connect(context.destination);

  streamId = recorder.stream.id;
  for (const track of getTracks()) track.addEventListener("ended", forgetMicrophoneSource);
}

function notifyListener(listener, samples, sampleRate) {
  try {
    listener(samples, sampleRate);
  } catch (error) {
    console.error(error);
  }
}

function disconnect(recorder) {
  recorder.src?.disconnect();
  processor?.disconnect();
}

/** Le prochain usage refera les branchements. */
export function forgetMicrophoneSource() {
  streamId = null;
}

/** Éteint le micro sans le fermer, si plus personne ne s'en sert. */
export function idleMicrophone() {
  if (!isMicrophoneUsed()) setTracksEnabled(false);
}
function setTracksEnabled(isEnabled) {
  for (const track of getTracks()) track.enabled = isEnabled;
}

/** Ferme tout : flux, branchements et contexte audio. */
export function resetMicrophone() {
  const recorder = getRecorder();
  releaseMicrophone();
  disconnect(recorder);
  processor = null;
  forgetMicrophoneSource();
  if (recorder.ac && recorder.ac.state !== "closed") recorder.ac.close().catch(() => {});
  recorder.ac = null;
}

export const getMicrophoneState = () => getRecorder().ac?.state;
export const getSampleRate = () => getRecorder().ac.sampleRate;
export const getMicrophoneName = () => getTracks()[0]?.label || "";
/** Remplit `samples` avec les derniers sons captés. */
export const readMicrophone = (samples) => analyser.getFloatTimeDomainData(samples);

const levelSamples = new Float32Array(LEVEL_SAMPLES);
/** Volume capté en ce moment, de 0 à 1. */
export function getMicrophoneLevel() {
  if (!analyser) return 0;
  readMicrophone(levelSamples);
  const energy = levelSamples.reduce((sum, sample) => sum + sample * sample, 0);
  return Math.sqrt(energy / levelSamples.length);
}

document.addEventListener("visibilitychange", () => {
  const context = getRecorder().ac;
  if (document.visibilityState === "hidden" || !context) return;
  if (context.state !== "running") context.resume().catch(() => {});
});
