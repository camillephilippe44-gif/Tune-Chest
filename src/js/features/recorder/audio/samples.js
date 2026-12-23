/** Échantillons d'un passage d'enregistrement, pour l'analyser ou dessiner sa forme d'onde. */
import { isAac, isMp3, isWav } from "../format.js";
import { decodeAudio } from "./decode.js";
import { readFrameIndex } from "./frames.js";
import { BYTES_PER_SAMPLE, FULL_SCALE, readWavHeader } from "./wav.js";

export const ANALYSIS_RATE = 16000;

/** Les premières trames décodées sont abîmées : on commence un peu avant le passage. */
const LEAD_IN_SECONDS = 0.3;
const MP3_LEAD_IN_FRAMES = 3;
const EXTRA_FRAMES = 3;

/** Rend `{ samples: de -1 à 1, sampleRate }` entre deux moments, en secondes. */
export function readSamples(recording, from, to) {
  if (isMp3(recording) || isAac(recording)) return readFrames(recording, from, to);
  return isWav(recording) ? readWav(recording, from, to) : readDecoded(recording, from, to);
}

async function readWav({ blob }, from, to) {
  const { sampleRate, dataOffset } = await readWavHeader(blob);
  const toByte = (time) =>
    dataOffset + Math.floor(Math.max(0, time) * sampleRate) * BYTES_PER_SAMPLE;
  const start = toByte(from);
  const end = Math.min(blob.size, toByte(to));
  const byteCount = Math.max(0, end - start);
  const wholeEnd = start + byteCount - (byteCount % BYTES_PER_SAMPLE);
  const integers = new Int16Array(await blob.slice(start, wholeEnd).arrayBuffer());
  return { samples: Float32Array.from(integers, (sample) => sample / FULL_SCALE), sampleRate };
}

async function readFrames(recording, from, to) {
  const { sampleRate, samplesPerFrame, positions } = await readFrameIndex(recording);
  const frameDuration = samplesPerFrame / sampleRate;
  const leadIn = isMp3(recording) ? MP3_LEAD_IN_FRAMES : 0;
  const wanted = Math.floor(Math.max(0, from - LEAD_IN_SECONDS) / frameDuration) - leadIn;
  const first = Math.max(0, wanted);
  const end = Math.min(positions.length - 1, Math.ceil(to / frameDuration) + EXTRA_FRAMES);
  if (end <= first) return { samples: new Float32Array(0), sampleRate: ANALYSIS_RATE };

  const part = await recording.blob.slice(positions[first], positions[end]).arrayBuffer();
  const decoded = (await decodeAudio(part, [ANALYSIS_RATE])).getChannelData(0);
  const start = Math.max(0, Math.round((from - first * frameDuration) * ANALYSIS_RATE));
  const count = Math.round((to - from) * ANALYSIS_RATE);
  return { samples: decoded.subarray(start, start + count), sampleRate: ANALYSIS_RATE };
}

/** Dernier fichier décodé en entier : les formats sans index (M4A…) ne se lisent pas par morceaux. */
let lastDecoded = { key: "" };

async function readDecoded({ id, blob }, from, to) {
  const key = `${id}|${blob.size}`;
  if (lastDecoded.key !== key) {
    const buffer = await decodeAudio(await blob.arrayBuffer());
    const { sampleRate } = buffer;
    lastDecoded = { key, samples: buffer.getChannelData(0), sampleRate };
  }
  const { samples, sampleRate } = lastDecoded;
  const part = samples.subarray(Math.floor(from * sampleRate), Math.floor(to * sampleRate));
  return { samples: part, sampleRate };
}

/** Libère la mémoire prise par le dernier fichier décodé. */
export function forgetDecodedAudio() {
  lastDecoded = { key: "" };
}

/** Ramène un passage au débit de l'analyse, par interpolation. */
export function toAnalysisRate({ samples, sampleRate }) {
  const step = sampleRate / ANALYSIS_RATE;
  const output = new Float32Array(Math.floor(samples.length / step));
  for (let index = 0; index < output.length; index++) {
    output[index] = interpolate(samples, index * step);
  }
  return output;
}

/** Valeur du son entre deux échantillons. */
export function interpolate(samples, position) {
  const index = Math.floor(position);
  const before = samples[index] || 0;
  const after = samples[Math.min(samples.length - 1, index + 1)] || 0;
  return before + (after - before) * (position - index);
}
