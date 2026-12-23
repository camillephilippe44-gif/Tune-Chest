/** Ralentir sans changer la hauteur, transposer sans changer la vitesse. Testé dans recorder.test.mjs. */
import { pause } from "./pause.js";
import { interpolate } from "./samples.js";

const WINDOW_SECONDS = 0.046;
const SMALLEST_WINDOW = 256;
const WORK_MS = 30;
const SEARCH_STEP = 2;
const COMPARE_STEP = 4;
const SMALLEST_WEIGHT = 0.001;

/**
 * Allonge un son `factor` fois, à la même hauteur (méthode WSOLA) : il est découpé en fenêtres qui se
 * chevauchent, chacune décalée un peu pour prolonger au mieux la précédente.
 */
export async function stretchTime(samples, sampleRate, factor, onProgress = () => {}) {
  const size = Math.max(SMALLEST_WINDOW, Math.round(sampleRate * WINDOW_SECONDS)) & ~1;
  const hop = size / 2;
  const length = Math.ceil(samples.length * factor);
  const output = new Float32Array(length + size);
  const weights = new Float32Array(length + size);
  const fade = createFade(size);
  let previous = 0;
  let pauseTime = performance.now();
  for (let count = 0; count * hop + size < output.length; count++) {
    const nominal = Math.round((count * hop) / factor);
    if (nominal + size >= samples.length) break;
    const start = count ? findBestStart(samples, previous + hop, nominal, size) : nominal;
    addWindow({ samples, start, output, weights, offset: count * hop, fade });
    previous = start;
    if (performance.now() - pauseTime > WORK_MS) {
      onProgress(nominal / samples.length);
      await pause();
      pauseTime = performance.now();
    }
  }
  for (let index = 0; index < length; index++) {
    if (weights[index] > SMALLEST_WEIGHT) output[index] /= weights[index];
  }
  return output.subarray(0, length);
}

const createFade = (size) =>
  Float32Array.from(
    { length: size },
    (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / size),
  );

/** Début, autour de `nominal`, du passage qui ressemble le plus à la suite naturelle du son. */
function findBestStart(samples, reference, nominal, size) {
  const reach = Math.round(size / 4);
  if (reference + size >= samples.length) return nominal;
  let best = nominal;
  let bestScore = -Infinity;
  for (let shift = -reach; shift <= reach; shift += SEARCH_STEP) {
    const start = nominal + shift;
    if (start < 0 || start + size > samples.length) continue;
    let score = 0;
    for (let index = 0; index < size; index += COMPARE_STEP) {
      score += samples[reference + index] * samples[start + index];
    }
    if (score > bestScore) {
      bestScore = score;
      best = start;
    }
  }
  return best;
}

function addWindow({ samples, start, output, weights, offset, fade }) {
  for (let index = 0; index < fade.length; index++) {
    output[offset + index] += samples[start + index] * fade[index];
    weights[offset + index] += fade[index];
  }
}

/** Joue le son `ratio` fois plus vite : plus court, et plus aigu. */
export function speedUp(samples, ratio) {
  const output = new Float32Array(Math.floor(samples.length / ratio));
  for (let index = 0; index < output.length; index++) {
    output[index] = interpolate(samples, index * ratio);
  }
  return output;
}
