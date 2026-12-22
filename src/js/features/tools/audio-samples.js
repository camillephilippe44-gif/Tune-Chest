/** Échantillons sonores : fichier WAV et changement de débit. Testé par tests/unit/audio.test.mjs. */
import { last } from "../../shared/lists.js";

const WAV_HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;

/** Fichier WAV mono 16 bits. `parts` : morceaux d'échantillons, `sampleCount` au total. */
export function createWavBlob(parts, sampleCount, sampleRate) {
  const header = createWavHeader(sampleCount * BYTES_PER_SAMPLE, sampleRate);
  return new Blob([header, ...parts], { type: "audio/wav" });
}

function createWavHeader(dataBytes, sampleRate) {
  const view = new DataView(new ArrayBuffer(WAV_HEADER_BYTES));
  let offset = 0;
  const writeText = (text) => {
    for (const letter of text) view.setUint8(offset++, letter.charCodeAt(0));
  };
  const writeInt32 = (value) => {
    view.setUint32(offset, value, true);
    offset += 4;
  };
  const writeInt16 = (value) => {
    view.setUint16(offset, value, true);
    offset += 2;
  };

  writeText("RIFF");
  writeInt32(WAV_HEADER_BYTES - 8 + dataBytes);
  writeText("WAVE");
  writeText("fmt ");
  writeInt32(16); // taille de cette partie
  writeInt16(1); // son non compressé
  writeInt16(1); // mono
  writeInt32(sampleRate);
  writeInt32(sampleRate * BYTES_PER_SAMPLE);
  writeInt16(BYTES_PER_SAMPLE);
  writeInt16(BYTES_PER_SAMPLE * 8);
  writeText("data");
  writeInt32(dataBytes);
  return view.buffer;
}

/**
 * Rend une fonction qui convertit un son, bloc après bloc, vers le débit `outputRate`.
 * Un filtre coupe d'abord les aigus que ce débit ne sait pas garder.
 */
export function createResampler(outputRate) {
  let step = 0;
  let smoothing = 0;
  let position = 0;
  let filtered = 0;
  let lastSample = 0;

  function prepare(inputRate) {
    const cutoff = (2 * Math.PI * (outputRate * 0.45)) / inputRate;
    step = inputRate / outputRate;
    smoothing = cutoff / (1 + cutoff);
  }

  return function resample(samples, inputRate) {
    if (!step) prepare(inputRate);
    const smooth = Float32Array.from(samples, (sample) => {
      filtered += smoothing * (sample - filtered);
      return filtered;
    });
    const output = [];
    while (position < smooth.length) {
      const index = Math.floor(position);
      const before = index >= 0 ? smooth[index] : lastSample;
      const after = index + 1 < smooth.length ? smooth[index + 1] : smooth[index];
      output.push(before + (after - before) * (position - index));
      position += step;
    }
    position -= smooth.length;
    lastSample = last(smooth);
    return output;
  };
}
