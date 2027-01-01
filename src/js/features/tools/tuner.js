/** Moteur de l'accordeur : écoute le micro, trouve la note, relance le micro s'il se bloque. */
import { getActiveTab } from "../../bridges/common.js";
import {
  addMicrophoneListener,
  getMicrophoneName,
  getMicrophoneState,
  getSampleRate,
  hasMicrophoneListeners,
  idleMicrophone,
  openMicrophone,
  readMicrophone,
  removeMicrophoneListener,
  resetMicrophone,
  setTunerRunning,
} from "./microphone.js";
import { describeMicrophoneError } from "./microphone-stream.js";
import { detectPitch } from "./pitch.js";

const TAB = "tun";
const SAMPLES = 4096;
const FRAMES_PER_READING = 3;
/** La note affichée est la médiane des dernières lectures. */
const READINGS_KEPT = 5;
const NOTE_KEPT_MS = 1500;

const OPEN_TIMEOUT_MS = 9000;
const WAKE_TIMEOUT_MS = 3500;
const WAKE_DELAY_MS = 600;
const WAKE_CHECK_MS = 1800;
const DEAD_AFTER_MS = 2500;
const DEAD_GRACE_MS = 3000;
const REVIVE_PAUSE_MS = 20000;

const EARPHONES = new RegExp(
  "airpods|bluetooth|buds|headset|hands-free|mains libres|casque|écouteur|" +
    "beats|jabra|bose|sony|jbl|sennheiser|soundcore",
  "i",
);
const ASK_TO_RESUME = "Touche « 🎙 Reprendre » pour relancer l’accordeur.";

let running = false;
let opening = false;
let reviving = false;
let lastRevival = 0;
let wakeUpNeeded = false;
let frame = 0;
let listeners = { onNote() {}, onLevel() {}, onStatus() {}, onStateChange() {} };
const sendSamples = (samples, sampleRate) => listeners.onSamples?.(samples, sampleRate);

/** L'accordeur est à l'écran : son onglet, ou sa petite fenêtre (tuner-window.js). */
let isInWindow = false;
export function setTunerWindow(isOpen) {
  isInWindow = isOpen;
}
const isShown = () => isInWindow || getActiveTab() === TAB;

/**
 * `onNote(hertz ou 0)`, `onLevel(volume)`, `onStatus(message)`, `onStateChange()`, et
 * `onSamples(échantillons, débit)`, facultative : tout le son, bloc après bloc.
 */
export function watchTuner(newListeners) {
  listeners = newListeners;
}
export const isTunerRunning = () => running;

export async function startTuner(timeout = OPEN_TIMEOUT_MS) {
  if (running || opening) return;
  opening = true;
  try {
    // « interrupted » (appel, Siri…) : ce contexte ne repartira pas.
    if (!["running", "suspended", undefined].includes(getMicrophoneState())) resetMicrophone();
    await withTimeout(openMicrophone(), timeout);
  } catch (error) {
    if (error.name === "Timeout") resetMicrophone();
    listeners.onStatus(error.name === "Timeout" ? ASK_TO_RESUME : describeMicrophoneError(error));
    listeners.onStateChange();
    return;
  } finally {
    opening = false;
  }
  if (!isShown()) return;

  setRunning(true);
  addMicrophoneListener(sendSamples);
  listeners.onStatus(describeMicrophone(getMicrophoneName()));
  listen();
}

export function stopTuner() {
  if (!running) return;
  cancelAnimationFrame(frame);
  setRunning(false);
  removeMicrophoneListener(sendSamples);
  idleMicrophone();
}

function setRunning(isRunning) {
  running = isRunning;
  setTunerRunning(isRunning);
  listeners.onStateChange();
}

function withTimeout(promise, delay) {
  const timeout = new Promise((_, reject) => {
    const error = Object.assign(new Error("délai"), { name: "Timeout" });
    setTimeout(() => reject(error), delay);
  });
  return Promise.race([promise, timeout]);
}

function describeMicrophone(name) {
  if (!EARPHONES.test(name)) return "Joue une corde…";
  return (
    `⚠️ Le micro utilisé est celui de tes écouteurs (${name}) : il capte mal les instruments. ` +
    "Déconnecte-les pour accorder avec le micro de l’appareil."
  );
}

function listen() {
  const samples = new Float32Array(SAMPLES);
  const sampleRate = getSampleRate();
  const isDead = createDeadDetector();
  let background = 0.002;
  let readings = [];
  let lastNote = 0;
  let frameCount = 0;

  const loop = () => {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    if (++frameCount % FRAMES_PER_READING) return;

    const now = performance.now();
    readMicrophone(samples);
    const { volume, fingerprint } = summarize(samples);
    background = followBackground(background, volume);
    listeners.onLevel(volume);
    if (isDead(volume, fingerprint, now)) {
      revive();
      return;
    }

    const frequency = detectPitch(samples, sampleRate, getThreshold(background));
    if (frequency) {
      readings = [...readings, frequency].slice(-READINGS_KEPT);
      lastNote = now;
      listeners.onNote(getMedian(readings));
    } else if (now - lastNote > NOTE_KEPT_MS) {
      readings = [];
      listeners.onNote(0);
    }
  };
  loop();
}

/** Volume du bloc, et une somme qui change dès que le son change. */
function summarize(samples) {
  let energy = 0;
  let fingerprint = 0;
  for (let index = 0; index < samples.length; index += 2) {
    energy += samples[index] * samples[index];
    fingerprint += samples[index] * (index + 1);
  }
  return { volume: Math.sqrt(energy / (samples.length / 2)), fingerprint };
}

/** Bruit de fond : descend vite, remonte lentement. */
const followBackground = (background, volume) =>
  volume < background ? background * 0.8 + volume * 0.2 : background * 0.997 + volume * 0.003;

/** Volume minimal d'une note : suit le bruit de fond, car chaque micro a son niveau. */
const getThreshold = (background) => Math.max(0.0012, Math.min(0.006, background * 2.2));

const getMedian = (values) => values.slice().sort((a, b) => a - b)[values.length >> 1];

/** Reconnaît un micro muet ou figé (coupure par l'iPhone) : silence parfait, ou son immobile. */
function createDeadDetector() {
  const start = performance.now();
  let deadSince = 0;
  let previous = null;
  return function isDead(volume, fingerprint, now) {
    const isFrozen = volume === 0 || fingerprint === previous;
    previous = fingerprint;
    if (!isFrozen) deadSince = 0;
    else deadSince ||= now;
    return isFrozen && now - deadSince > DEAD_AFTER_MS && now - start > DEAD_GRACE_MS;
  };
}

/** Relance le micro ; s'il vient déjà de l'être, demande un geste à la personne. */
async function revive() {
  if (reviving) return;
  stopTuner();
  resetMicrophone();
  if (Date.now() - lastRevival < REVIVE_PAUSE_MS) {
    listeners.onStatus("Le micro ne répond plus : touche « 🎙 Reprendre ».");
    return;
  }
  reviving = true;
  lastRevival = Date.now();
  listeners.onStatus("Micro relancé…");
  await startTuner();
  reviving = false;
}

// Veille ou changement d'appli : tout est libéré. Au retour, l'accordeur repart seul, ou attend
// un geste si l'iPhone l'exige.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") fallAsleep();
  else if (wakeUpNeeded) wakeUp();
});

function fallAsleep() {
  if (!running && !isShown()) return;
  wakeUpNeeded ||= running;
  stopTuner();
  if (!hasMicrophoneListeners()) resetMicrophone();
}

function wakeUp() {
  wakeUpNeeded = false;
  if (!isShown()) return;
  setTimeout(async () => {
    lastRevival = 0;
    await startTuner(WAKE_TIMEOUT_MS);
    setTimeout(checkWakeUp, WAKE_CHECK_MS);
  }, WAKE_DELAY_MS);
}

function checkWakeUp() {
  if (!isShown() || (running && getMicrophoneState() === "running")) return;
  stopTuner();
  resetMicrophone();
  listeners.onStatus(ASK_TO_RESUME);
}
