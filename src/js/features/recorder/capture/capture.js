/**
 * Prise de son : MP3 encodé au fur et à mesure, ou WAV si l'encodeur ne se charge pas.
 * L'enregistrement est gardé à l'arrêt, avec sa date et son lieu dans le nom. Si l'iPhone coupe le
 * micro (écran verrouillé, appel), il est rouvert dès que possible et l'enregistrement continue.
 */
import {
  addMicrophoneListener,
  createResampler,
  createWavBlob,
  getAudioContext,
  idleMicrophone,
  keepMicrophoneOpen,
  openMicrophone,
  removeMicrophoneListener,
  restartMicrophone,
} from "../../../bridges/audio.js";
import { createAutoGain } from "../../../shared/audio/auto-gain.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { updateWakeLock } from "../../../bridges/scores.js";
import { createMp3Encoder } from "../audio/mp3.js";
import { pause } from "../audio/pause.js";
import { normalizeWav } from "../audio/wav.js";
import { getCurrentPlace } from "../place-of.js";
import { saveRecording } from "../storage/recordings.js";
import { findAddress, locate } from "./place.js";
import { chooseSampleRate, getQuality } from "./quality.js";
import { createRescueCopy } from "./rescue.js";
import { createSilenceWatch } from "./silence-watch.js";

const WAV_RATE = 22050;
const WAV_BLOCK_SECONDS = 10;
/** Volume trouvé au dernier enregistrement : le micro de chaque téléphone a le sien. */
const GAIN_KEY = "tc_mg";
const HIGHEST_SAMPLE = 32767;
const SHORTEST_SECONDS = 1;
const ADDRESS_TIMEOUT_MS = 4000;
const WAKE_LOCK_DELAY_MS = 60;
const WATCH_EVERY_MS = 1000;

let current = null;

export const isRecording = () => Boolean(current);
/** Durée du son vraiment capté : sans les pauses ni les coupures du micro. */
export const getElapsedSeconds = () => (current ? current.writer.getDuration() : 0);
export const isPaused = () => Boolean(current?.isPaused);
/** Le micro ne donne plus de son. */
export const isMicrophoneCut = () =>
  Boolean(current) && !current.isPaused && current.watch.isCut(Date.now());

/**
 * Commence à enregistrer. Échoue si le micro est refusé. `onCut(secondes)` : le micro a été coupé
 * pendant ce temps, puis est revenu.
 */
export async function startRecording(onCut = () => {}) {
  const readPosition = locate();
  await openMicrophone();
  const { bitRate, ...quality } = getQuality();
  const sampleRate = chooseSampleRate(quality.sampleRate, getAudioContext().sampleRate);
  const name = createName(new Date());
  const describe = () => ({ name, seconds: writer.getDuration() });
  const rescue = createRescueCopy(String(Date.now()), describe);
  const encoder = await createMp3EncoderSafely(sampleRate, bitRate, rescue.add);
  const writer = encoder
    ? createSampleWriter(sampleRate, sampleRate, encoder.push)
    : createWavWriter();
  const watch = createSilenceWatch(Date.now(), onCut);
  const listen = (samples, inputRate) => {
    if (capture.isPaused) return;
    watch.hear(Date.now());
    writer.listen(samples, inputRate);
  };
  const timer = setInterval(reviveMicrophone, WATCH_EVERY_MS);
  const capture = { name, readPosition, encoder, writer, rescue, watch, listen, timer };
  current = capture;
  keepMicrophoneOpen(true);
  addMicrophoneListener(listen);
  refreshWakeLock();
}

/** Rouvre le micro coupé, une fois l'appli revenue à l'écran. */
function reviveMicrophone() {
  if (document.hidden || current.isPaused || !current.watch.shouldRetry(Date.now())) return;
  // D'abord un simple réveil, puis tout rouvrir.
  const reopen = current.watch.getRetryCount() > 1 ? restartMicrophone : openMicrophone;
  reopen().catch((error) => console.warn("Micro pas encore rendu", error));
}

export function pauseRecording() {
  if (!current) return;
  current.isPaused = true;
  current.rescue.save();
}
export async function resumeRecording() {
  if (!current) return;
  current.watch.restart(Date.now());
  current.isPaused = false;
  await openMicrophone();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) current?.rescue.save();
});

const createMp3EncoderSafely = (sampleRate, bitRate, onBytes) =>
  createMp3Encoder(sampleRate, bitRate, onBytes).catch((error) => {
    console.warn("Pas d'encodeur MP3 : enregistrement en WAV", error);
    return null;
  });

/** L'écran reste allumé pendant l'enregistrement. */
const refreshWakeLock = () => setTimeout(updateWakeLock, WAKE_LOCK_DELAY_MS);

/** Convertit le son du micro en entiers 16 bits, et le donne par blocs à `onBlock`. */
function createSampleWriter(sampleRate, blockSize, onBlock) {
  const resample = createResampler(sampleRate);
  const autoGain = createAutoGain(Number(readSettingText(GAIN_KEY)) || 1);
  let block = new Int16Array(blockSize);
  let filled = 0;
  let count = 0;

  function flush() {
    if (!filled) return;
    onBlock(block.slice(0, filled));
    count += filled;
    filled = 0;
  }
  function listen(samples, inputRate) {
    for (const sample of autoGain.process(resample(samples, inputRate), sampleRate)) {
      block[filled++] = sample * HIGHEST_SAMPLE;
      if (filled === block.length) flush();
    }
  }
  /** Un essai trop court ne dit rien du micro. */
  function keepGain() {
    if (autoGain.hasHeardMusic()) writeSettingText(GAIN_KEY, autoGain.getGain().toFixed(1));
  }
  return {
    listen,
    flush,
    keepGain,
    getDuration: () => (count + filled) / sampleRate,
    getCount: () => count,
  };
}

function createWavWriter() {
  const parts = [];
  // Un bloc rangé dans un Blob ne pèse plus sur la mémoire de la page.
  const keep = (block) => parts.push(new Blob([block]));
  const writer = createSampleWriter(WAV_RATE, WAV_RATE * WAV_BLOCK_SECONDS, keep);
  const createBlob = () => createWavBlob(parts, writer.getCount(), WAV_RATE);
  return { ...writer, createBlob };
}

function endCapture() {
  const capture = current;
  current = null;
  clearInterval(capture.timer);
  keepMicrophoneOpen(false);
  removeMicrophoneListener(capture.listen);
  capture.writer.flush();
  idleMicrophone();
  refreshWakeLock();
  return capture;
}

/** Arrête sans rien garder. */
export function cancelRecording() {
  if (!current) return;
  const { encoder, rescue } = endCapture();
  encoder?.cancel();
  rescue.clear();
}

/** Arrête et garde. Rend l'enregistrement, ou `null` s'il dure moins d'une seconde. */
export async function stopRecording() {
  if (!current) return null;
  const { name, encoder, writer, rescue, readPosition } = endCapture();
  const duration = writer.getDuration();
  if (duration < SHORTEST_SECONDS) {
    encoder?.cancel();
    rescue.clear();
    return null;
  }
  writer.keepGain();
  const sound = encoder ? await finishMp3(encoder) : await finishWav(writer);
  const recording = {
    id: String(Date.now()),
    t: Date.now(),
    dur: duration,
    name,
    sp: getCurrentPlace(),
    ...sound,
  };
  await addPlace(recording, readPosition());
  await saveRecording(recording);
  // Seulement une fois l'enregistrement gardé : s'il ne peut pas l'être, la copie reste.
  rescue.clear();
  return recording;
}

const finishMp3 = async (encoder) => ({
  blob: await encoder.finish(),
  mime: "audio/mpeg",
  norm: 1,
});

async function finishWav(writer) {
  const original = writer.createBlob();
  const { blob, gain } = await normalizeWav(original).catch(() => ({ blob: original, gain: 1 }));
  return { blob, mime: "audio/wav", norm: Math.round(gain * 100) / 100 };
}

function createName(date) {
  const day = date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const time = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `Enregistrement du ${day} à ${time}`;
}

async function addPlace(recording, position) {
  if (!position) return;
  Object.assign(recording, position);
  const address = await Promise.race([findAddress(position), pause(ADDRESS_TIMEOUT_MS)]);
  if (address?.city) recording.name += ` · ${address.city}`;
  if (address?.where) recording.where = address.where;
}
