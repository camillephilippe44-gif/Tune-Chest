/**
 * Force des douze notes toutes les 20 ms, tous octaves confondus : ce que l'on entend quand
 * plusieurs instruments jouent ensemble.
 */
import { ANALYSIS_RATE } from "../audio/decode.js";
import { pause } from "../pause.js";
import { createFourierTransform } from "./fft.js";

const SIZE = 4096;
const HALF = SIZE / 2;
const WINDOW = 1024;
const HOP = 320;
/** Notes écoutées (numéros MIDI), avec quatre harmoniques de plus en plus faibles. */
const LOWEST_PITCH = 60;
const HIGHEST_PITCH = 88;
const HARMONICS = 4;
const HARMONIC_FADE = 0.7;
/** Juste à côté de la note : ce qui s'y entend aussi n'est pas elle. */
const BELOW = 0.971;
const ABOVE = 1.03;
const PAUSE_EVERY = 100;

/** Rend `{ strengths, count, step }` : douze valeurs par instant, `step` secondes entre deux. */
export async function measureChroma(samples, onProgress = () => {}) {
  const spectra = await computeSpectra(samples, onProgress);
  const tuning = estimateTuning(spectra);
  const strengths = new Float32Array(spectra.length * 12);
  const bins = listHarmonicBins(tuning);
  spectra.forEach((spectrum, frame) => {
    for (const { note, harmonics } of bins) {
      let strength = 0;
      let weight = 1;
      for (const bin of harmonics) {
        const around = Math.min(readPeak(spectrum, bin * BELOW), readPeak(spectrum, bin * ABOVE));
        strength += weight * (readPeak(spectrum, bin) - around);
        weight *= HARMONIC_FADE;
      }
      const index = frame * 12 + note;
      if (strength > strengths[index]) strengths[index] = strength;
    }
  });
  return { strengths, count: spectra.length, step: HOP / ANALYSIS_RATE };
}

/** Force de chaque fréquence, à chaque instant. */
async function computeSpectra(samples, onProgress) {
  const count = Math.max(0, Math.floor((samples.length - WINDOW) / HOP));
  const transform = createFourierTransform(SIZE);
  const fade = Float32Array.from(
    { length: WINDOW },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WINDOW),
  );
  const real = new Float32Array(SIZE);
  const imaginary = new Float32Array(SIZE);
  const spectra = [];

  // Deux instants par transformée : l'un dans la partie réelle, l'autre dans l'imaginaire.
  for (let frame = 0; frame < count; frame += 2) {
    real.fill(0);
    imaginary.fill(0);
    const start = frame * HOP;
    for (let i = 0; i < WINDOW; i++) {
      real[i] = samples[start + i] * fade[i];
      imaginary[i] = (samples[start + HOP + i] || 0) * fade[i];
    }
    transform(real, imaginary);
    spectra.push(...separate(real, imaginary));
    if (frame % PAUSE_EVERY !== 0) continue;
    onProgress(frame / count);
    await pause();
  }
  return spectra;
}

function separate(real, imaginary) {
  const first = new Float32Array(HALF);
  const second = new Float32Array(HALF);
  for (let k = 1; k < HALF; k++) {
    const mirror = SIZE - k;
    const firstReal = (real[k] + real[mirror]) / 2;
    const firstImaginary = (imaginary[k] - imaginary[mirror]) / 2;
    const secondReal = (imaginary[k] + imaginary[mirror]) / 2;
    const secondImaginary = (real[mirror] - real[k]) / 2;
    // Racine de la force : les notes fortes n'écrasent pas les autres.
    first[k] = Math.pow(firstReal * firstReal + firstImaginary * firstImaginary, 0.25);
    second[k] = Math.pow(secondReal * secondReal + secondImaginary * secondImaginary, 0.25);
  }
  return [first, second];
}

/** Accordage du groupe : écart au diapason, en part de demi-ton (−0,5 à 0,5). */
function estimateTuning(spectra) {
  let x = 0;
  let y = 0;
  for (let frame = 0; frame < spectra.length; frame += 5) {
    const spectrum = spectra[frame];
    for (let k = 70; k < 500; k++) {
      const [before, here, after] = [spectrum[k - 1], spectrum[k], spectrum[k + 1]];
      if (here <= before || here < after) continue;
      const curve = before - 2 * here + after;
      const bin = k + (curve ? (0.5 * (before - after)) / curve : 0);
      const pitch = 69 + 12 * Math.log2((bin * ANALYSIS_RATE) / SIZE / 440);
      const weight = here * here;
      x += weight * Math.cos(2 * Math.PI * pitch);
      y += weight * Math.sin(2 * Math.PI * pitch);
    }
  }
  return Math.atan2(y, x) / 2 / Math.PI;
}

/** Place des harmoniques de chaque note dans un spectre. */
function listHarmonicBins(tuning) {
  const bins = [];
  for (let pitch = LOWEST_PITCH; pitch <= HIGHEST_PITCH; pitch++) {
    const frequency = 440 * Math.pow(2, (pitch + tuning - 69) / 12);
    const bin = (frequency * SIZE) / ANALYSIS_RATE;
    const harmonics = Array.from({ length: HARMONICS }, (_, i) => bin * (i + 1));
    bins.push({ note: pitch % 12, harmonics });
  }
  return bins;
}

function readPeak(spectrum, bin) {
  const nearest = Math.round(bin);
  if (nearest + 1 >= HALF) return 0;
  return Math.max(spectrum[nearest - 1], spectrum[nearest], spectrum[nearest + 1]);
}

/** Même son, deux fois plus vite : pour quelqu'un qui joue lentement. */
export function halveChroma({ strengths, count, step }) {
  const half = count >> 1;
  const halved = new Float32Array(half * 12);
  for (let frame = 0; frame < half; frame++) {
    for (let note = 0; note < 12; note++) {
      const first = strengths[2 * frame * 12 + note];
      halved[frame * 12 + note] = (first + strengths[(2 * frame + 1) * 12 + note]) / 2;
    }
  }
  return { strengths: halved, count: half, step };
}
