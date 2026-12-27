/** Enregistrement au micro : décompte, capture en mémoire, arrêt à la main ou automatique. */
import {
  addMicrophoneListener,
  createResampler,
  getMicrophoneLevel,
  idleMicrophone,
  openMicrophone,
  removeMicrophoneListener,
} from "../../../bridges/audio.js";
import { updateWakeLock } from "../../../bridges/scores.js";
import { ANALYSIS_RATE } from "../audio/decode.js";
import { beep } from "./beep.js";
import { createStopRule } from "./stop-rule.js";

const COUNTDOWN = [4, 3, 2, 1];
const COUNTDOWN_STEP_MS = 480;
const START_DELAY_MS = 250;
const WAKE_LOCK_DELAY_MS = 60;

const IDLE = "idle";
/** Le micro s'ouvre, puis le décompte passe. */
const PREPARING = "preparing";
const RECORDING = "recording";
let state = IDLE;
/** Enregistrement en cours : `{ finish(isKept) }`. */
let current = null;

export const isRecording = () => state === RECORDING;
export const isPreparing = () => state === PREPARING;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * `listener` : `{ onReady(), onCount(nombre), onStart(), onLevel(volume, secondes) }`.
 * Rend les échantillons à 16 000 Hz, ou `null` si la personne annule. Échoue sans micro.
 */
export async function record(listener, { hasCountdown, longest }) {
  state = PREPARING;
  try {
    await openMicrophone();
    listener.onReady();
    if (hasCountdown) await countDown(listener);
    if (!isPreparing()) return null;
    // Le micro a pu s'éteindre pendant le décompte.
    await openMicrophone();
  } catch (error) {
    state = IDLE;
    throw error;
  }
  if (!isPreparing()) return null;
  state = RECORDING;
  setTimeout(updateWakeLock, WAKE_LOCK_DELAY_MS);
  listener.onStart();
  const samples = await capture(listener, longest);
  setTimeout(updateWakeLock, WAKE_LOCK_DELAY_MS);
  return samples;
}

async function countDown({ onCount }) {
  for (const number of COUNTDOWN) {
    if (!isPreparing()) return;
    onCount(number);
    beep(number === 1 ? 1000 : 700, 0.12);
    await wait(COUNTDOWN_STEP_MS);
  }
  if (!isPreparing()) return;
  beep(1400, 0.2);
  await wait(START_DELAY_MS);
}

function capture({ onLevel }, longest) {
  const resample = createResampler(ANALYSIS_RATE);
  const shouldStop = createStopRule(longest);
  const startedAt = Date.now();
  const blocks = [];
  let frame = 0;
  const listen = (samples, sampleRate) => {
    blocks.push(Float32Array.from(resample(samples, sampleRate)));
  };
  const watch = () => {
    const level = getMicrophoneLevel();
    const seconds = (Date.now() - startedAt) / 1000;
    onLevel(level, seconds);
    if (shouldStop(level, seconds)) stopRecording();
    else frame = requestAnimationFrame(watch);
  };

  return new Promise((resolve) => {
    current = {
      finish(isKept) {
        cancelAnimationFrame(frame);
        removeMicrophoneListener(listen);
        idleMicrophone();
        current = null;
        state = IDLE;
        resolve(isKept ? joinBlocks(blocks) : null);
      },
    };
    addMicrophoneListener(listen);
    watch();
  });
}

function joinBlocks(blocks) {
  const samples = new Float32Array(blocks.reduce((length, block) => length + block.length, 0));
  let offset = 0;
  for (const block of blocks) {
    samples.set(block, offset);
    offset += block.length;
  }
  return samples;
}

export const stopRecording = () => current?.finish(true);

/** Arrête sans rien garder, pendant le décompte ou l'enregistrement. */
export function cancelRecording() {
  if (isPreparing()) {
    state = IDLE;
    idleMicrophone();
  }
  current?.finish(false);
}
