/** Fichiers WAV mono 16 bits, lus par tranches : une session de deux heures ne tient pas en mémoire. */
import { pause } from "./pause.js";

const HEADER_BYTES = 512;
const FIRST_CHUNK = 12;
const CHUNK_HEADER = 8;
const DEFAULT_HEADER = { sampleRate: 22050, dataOffset: 44 };
export const BYTES_PER_SAMPLE = 2;
export const FULL_SCALE = 32768;

const BLOCK_BYTES = 1 << 21;
const HISTOGRAM_SIZE = 1024;
const HISTOGRAM_STEP = FULL_SCALE / HISTOGRAM_SIZE;
/** Part des échantillons les plus forts qu'on laisse dépasser (claquements, chocs). */
const IGNORED_SHARE = 0.001;
const TARGET_PEAK = 0.89;
const MAX_GAIN = 12;
const USEFUL_GAIN = 1.15;
const LIMITER_START = 0.85;

const headers = new WeakMap();

/** Rend `{ sampleRate, dataOffset }`. */
export async function readWavHeader(blob) {
  if (!headers.has(blob)) {
    headers.set(blob, parseWavHeader(await blob.slice(0, HEADER_BYTES).arrayBuffer()));
  }
  return headers.get(blob);
}

export function parseWavHeader(bytes) {
  const view = new DataView(bytes);
  const header = { ...DEFAULT_HEADER };
  let offset = FIRST_CHUNK;
  while (offset + CHUNK_HEADER <= view.byteLength) {
    const name = String.fromCharCode(...new Uint8Array(bytes, offset, 4));
    const size = view.getUint32(offset + 4, true);
    if (name === "fmt ") header.sampleRate = view.getUint32(offset + 12, true);
    if (name === "data") return { ...header, dataOffset: offset + CHUNK_HEADER };
    offset += CHUNK_HEADER + size + (size % 2);
  }
  return header;
}

/** Échantillons (entiers 16 bits), bloc après bloc. */
export async function* readBlocks(blob, blockBytes = BLOCK_BYTES) {
  const { dataOffset } = await readWavHeader(blob);
  for (let start = dataOffset; start < blob.size; start += blockBytes) {
    const end = Math.min(blob.size, start + blockBytes);
    const wholeEnd = end - ((end - start) % BYTES_PER_SAMPLE);
    yield new Int16Array(await blob.slice(start, wholeEnd).arrayBuffer());
  }
}

/** Monte le son d'un enregistrement trop faible. Rend `{ blob, gain }` ; `gain` vaut 1 si inutile. */
export async function normalizeWav(blob) {
  const gain = await findGain(blob);
  if (gain < USEFUL_GAIN) return { blob, gain: 1 };
  const { dataOffset } = await readWavHeader(blob);
  const parts = [await blob.slice(0, dataOffset).arrayBuffer()];
  for await (const samples of readBlocks(blob)) {
    parts.push(samples.map((sample) => amplify(sample, gain)));
    await pause();
  }
  return { blob: new Blob(parts, { type: "audio/wav" }), gain };
}

async function findGain(blob) {
  const histogram = new Uint32Array(HISTOGRAM_SIZE);
  let count = 0;
  for await (const samples of readBlocks(blob)) {
    for (const sample of samples) {
      const level = Math.floor(Math.abs(sample) / HISTOGRAM_STEP);
      histogram[Math.min(HISTOGRAM_SIZE - 1, level)]++;
    }
    count += samples.length;
  }
  if (!count) return 1;
  return Math.min(TARGET_PEAK / findPeak(histogram, count), MAX_GAIN);
}

function findPeak(histogram, count) {
  let ignored = 0;
  let level = HISTOGRAM_SIZE - 1;
  for (; level > 0; level--) {
    ignored += histogram[level];
    if (ignored > count * IGNORED_SHARE) break;
  }
  return (level + 1) / HISTOGRAM_SIZE;
}

/** Au-delà du seuil, le son est arrondi au lieu d'être coupé net. */
function amplify(sample, gain) {
  const value = (sample / FULL_SCALE) * gain;
  const level = Math.abs(value);
  const room = 1 - LIMITER_START;
  const limited =
    level > LIMITER_START
      ? Math.sign(value) * (LIMITER_START + room * Math.tanh((level - LIMITER_START) / room))
      : value;
  return Math.round(limited * (FULL_SCALE - 1));
}
