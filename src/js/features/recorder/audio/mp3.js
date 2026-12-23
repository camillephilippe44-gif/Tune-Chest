/** Encodage MP3 (LAME, licence LGPL, https://lame.sourceforge.io : fichier séparé vendor/lame.min.js). */
/* global lamejs */
import { loadLibrary } from "../../../shared/load-library.js";
import workerSource from "./mp3.worker.js";
import { pause } from "./pause.js";
import { BYTES_PER_SAMPLE, readBlocks, readWavHeader } from "./wav.js";

const LIBRARY = "vendor/lame.min.js";
const MIME = "audio/mpeg";
const WORKER_TIMEOUT_MS = 4000;
const SAMPLE_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
const BLOCK_SECONDS = 2;

const loadEncoder = () =>
  loadLibrary(LIBRARY, () => typeof lamejs !== "undefined" && Boolean(lamejs.Mp3Encoder));

/**
 * Rend `{ push(échantillons), finish(): promesse du fichier, cancel() }`.
 * `onBytes` reçoit chaque morceau du fichier dès qu'il est encodé.
 */
export async function createMp3Encoder(sampleRate, bitRate, onBytes = () => {}) {
  await loadEncoder();
  try {
    return await createWorkerEncoder(sampleRate, bitRate, onBytes);
  } catch (error) {
    console.warn("Encodage MP3 sur la page", error);
    return createPageEncoder(sampleRate, bitRate, onBytes);
  }
}

async function createWorkerEncoder(sampleRate, bitRate, onBytes) {
  const script = new Blob([workerSource], { type: "text/javascript" });
  const worker = new Worker(URL.createObjectURL(script));
  const library = new URL(LIBRARY, location.href).href;
  await startWorker(worker, { library, sampleRate, bitRate });

  const { parts, add } = createPartList(onBytes);
  let onDone = () => {};
  worker.onmessage = ({ data: { bytes, isDone } }) => {
    add(bytes);
    if (isDone) onDone();
  };
  return {
    push: (samples) => worker.postMessage({ samples }, [samples.buffer]),
    finish: () =>
      new Promise((resolve) => {
        onDone = () => {
          worker.terminate();
          resolve(new Blob(parts, { type: MIME }));
        };
        worker.postMessage({ end: true });
      }),
    cancel: () => worker.terminate(),
  };
}

function startWorker(worker, settings) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("worker")), WORKER_TIMEOUT_MS);
    worker.onmessage = () => {
      clearTimeout(timer);
      resolve();
    };
    worker.onerror = (error) => {
      clearTimeout(timer);
      worker.terminate();
      reject(error);
    };
    worker.postMessage(settings);
  });
}

/** Morceaux du fichier, dans l'ordre. */
function createPartList(onBytes) {
  const parts = [];
  const add = (bytes) => {
    if (!bytes.length) return;
    parts.push(bytes);
    onBytes(bytes);
  };
  return { parts, add };
}

function createPageEncoder(sampleRate, bitRate, onBytes = () => {}) {
  const encoder = new lamejs.Mp3Encoder(1, sampleRate, bitRate);
  const { parts, add } = createPartList(onBytes);
  return {
    push: (samples) => add(new Uint8Array(encoder.encodeBuffer(samples))),
    finish: async () => new Blob([...parts, new Uint8Array(encoder.flush())], { type: MIME }),
    cancel: () => {},
  };
}

/** Rend un fichier MP3, ou `null` si le débit du WAV n'est pas connu de l'encodeur. */
export async function convertWavToMp3(blob, bitRate) {
  const { sampleRate } = await readWavHeader(blob);
  if (!SAMPLE_RATES.includes(sampleRate)) return null;
  await loadEncoder();
  const encoder = createPageEncoder(sampleRate, bitRate);
  for await (const samples of readBlocks(blob, sampleRate * BYTES_PER_SAMPLE * BLOCK_SECONDS)) {
    encoder.push(samples);
    await pause();
  }
  return encoder.finish();
}
