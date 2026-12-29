/** Forme d'onde d'un enregistrement : calculée une fois, puis gardée. */
import { findPeaks, keepPeaks } from "../storage/peaks-store.js";
import { pause } from "./pause.js";
import { readSamples } from "./samples.js";

const POINT_COUNT = 600;
const STEP_SECONDS = 30;
const SAMPLE_STEP = 8;
const HIGHEST = 255;
const SILENCE = 0.02;
const LOWEST_LOUDNESS = 0.01;
/** Le niveau de référence ignore les quelques points les plus forts. */
const LOUDNESS_RANK = 0.985;

const calculations = new Map();

/**
 * Rend `{ peaks: 600 valeurs de 0 à 255, loudness: niveau de référence }`.
 * `onProgress(peaks, part)` reçoit la forme d'onde au fur et à mesure.
 */
export async function getPeaks(recording, onProgress) {
  const known = await findKnownPeaks(recording);
  if (known) return known;
  const key = `${recording.id}|${recording.blob.size}`;
  if (!calculations.has(key)) {
    const calculation = computePeaks(recording, onProgress);
    calculations.set(key, calculation);
    const forget = () => calculations.delete(key);
    calculation.then(forget, forget);
  }
  const result = await calculations.get(key);
  if (recording.isTemporary) return result;
  await keepPeaks(recording, result).catch((error) => {
    console.warn("Forme d'onde non gardée", error);
  });
  return result;
}

/** Les versions d'avant la 6.9 gardaient la forme d'onde dans la fiche (`pk`, `pkx`). */
async function findKnownPeaks(recording) {
  const { pk: peaks, pkx: loudness } = recording;
  if (peaks?.length && loudness) return { peaks, loudness };
  try {
    return await findPeaks(recording);
  } catch (error) {
    console.warn("Formes d'onde illisibles", error);
    return null;
  }
}

async function computePeaks(recording, onProgress) {
  const duration = recording.dur;
  if (!duration) throw new Error("durée inconnue");
  const points = new Array(POINT_COUNT).fill(0);
  let hasSound = false;
  let failure = new Error("lecture impossible");
  for (let start = 0; start < duration; start += STEP_SECONDS) {
    const end = Math.min(duration, start + STEP_SECONDS);
    try {
      const { samples } = await readSamples(recording, start, end);
      hasSound = true;
      addPeaks(points, samples, start / duration, (end - start) / duration);
    } catch (error) {
      failure = error;
      continue;
    }
    onProgress(scale(points), Math.min(1, end / duration));
    await pause();
  }
  if (!hasSound) throw failure;
  return { peaks: scale(points), loudness: getLoudness(points) };
}

/** `start` et `length` : place du passage dans l'enregistrement, de 0 à 1. */
function addPeaks(points, samples, start, length) {
  for (let index = 0; index < samples.length; index += SAMPLE_STEP) {
    const place = start + (index / samples.length) * length;
    const point = Math.min(points.length - 1, Math.floor(place * points.length));
    points[point] = Math.max(points[point], Math.abs(samples[index]));
  }
}

function scale(points) {
  const highest = Math.max(SILENCE, ...points);
  return points.map((point) => Math.round(Math.min(1, point / highest) * HIGHEST));
}

function getLoudness(points) {
  const sorted = [...points].sort((a, b) => a - b);
  return Math.max(LOWEST_LOUDNESS, sorted[Math.floor(sorted.length * LOUDNESS_RANK)]);
}
