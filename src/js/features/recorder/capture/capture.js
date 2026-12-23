/**
 * Prise de son : MP3 encodé au fur et à mesure, ou WAV si l'encodeur ne se charge pas.
 * L'enregistrement est gardé à l'arrêt, avec sa date et son lieu dans le nom.
 */
import {
  addMicrophoneListener,
  createResampler,
  createWavBlob,
  idleMicrophone,
  openMicrophone,
  removeMicrophoneListener,
} from "../../../shared/legacy-audio.js";
import { updateWakeLock } from "../../../shared/legacy-scores.js";
import { createMp3Encoder } from "../audio/mp3.js";
import { pause } from "../audio/pause.js";
import { normalizeWav } from "../audio/wav.js";
import { saveRecording } from "../storage/recordings.js";
import { findAddress, locate } from "./place.js";
import { getQuality } from "./quality.js";

const WAV_RATE = 22050;
const WAV_BLOCK_SECONDS = 10;
const GAIN = 1.4;
const HIGHEST_SAMPLE = 32767;
const SHORTEST_SECONDS = 1;
const ADDRESS_TIMEOUT_MS = 4000;
const WAKE_LOCK_DELAY_MS = 60;

let current = null;

export const isRecording = () => Boolean(current);
export const getElapsedSeconds = () => (current ? (Date.now() - current.startedAt) / 1000 : 0);

/** Commence à enregistrer. Échoue si le micro est refusé. */
export async function startRecording() {
  const readPosition = locate();
  await openMicrophone();
  const { sampleRate, bitRate } = getQuality();
  const encoder = await createMp3EncoderSafely(sampleRate, bitRate);
  const writer = encoder
    ? createSampleWriter(sampleRate, sampleRate, encoder.push)
    : createWavWriter();
  addMicrophoneListener(writer.listen);
  current = { startedAt: Date.now(), readPosition, encoder, writer };
  refreshWakeLock();
}

const createMp3EncoderSafely = (sampleRate, bitRate) =>
  createMp3Encoder(sampleRate, bitRate).catch((error) => {
    console.warn("Pas d'encodeur MP3 : enregistrement en WAV", error);
    return null;
  });

/** L'écran reste allumé pendant l'enregistrement (js/legacy/10-grilles-partitions.js). */
const refreshWakeLock = () => setTimeout(updateWakeLock, WAKE_LOCK_DELAY_MS);

/** Convertit le son du micro en entiers 16 bits, et le donne par blocs à `onBlock`. */
function createSampleWriter(sampleRate, blockSize, onBlock) {
  const resample = createResampler(sampleRate);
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
    for (const sample of resample(samples, inputRate)) {
      block[filled++] = Math.max(-1, Math.min(1, sample * GAIN)) * HIGHEST_SAMPLE;
      if (filled === block.length) flush();
    }
  }
  return { listen, flush, getDuration: () => count / sampleRate, getCount: () => count };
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
  removeMicrophoneListener(capture.writer.listen);
  capture.writer.flush();
  idleMicrophone();
  refreshWakeLock();
  return capture;
}

/** Arrête sans rien garder. */
export function cancelRecording() {
  if (current) endCapture().encoder?.cancel();
}

/** Arrête et garde. Rend l'enregistrement, ou `null` s'il dure moins d'une seconde. */
export async function stopRecording() {
  if (!current) return null;
  const { encoder, writer, readPosition } = endCapture();
  const duration = writer.getDuration();
  if (duration < SHORTEST_SECONDS) {
    encoder?.cancel();
    return null;
  }
  const sound = encoder ? await finishMp3(encoder) : await finishWav(writer);
  const recording = {
    id: String(Date.now()),
    t: Date.now(),
    dur: duration,
    name: createName(new Date()),
    ...sound,
  };
  await addPlace(recording, readPosition());
  await saveRecording(recording);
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
