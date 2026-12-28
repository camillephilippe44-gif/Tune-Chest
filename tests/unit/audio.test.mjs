/** Son : fichier WAV et changement de débit (src/js/features/tools/audio-samples.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { createResampler, createWavBlob } from "../../src/js/features/tools/audio-samples.js";

test("l'en-tête du WAV décrit le son", async () => {
  const samples = new Int16Array([1, 2, 3]);
  const bytes = await createWavBlob([samples], samples.length, 22050).arrayBuffer();
  const view = new DataView(bytes);
  const readText = (offset) => String.fromCharCode(...new Uint8Array(bytes, offset, 4));
  assert.equal(bytes.byteLength, 50);
  assert.deepEqual([0, 8, 12, 36].map(readText), ["RIFF", "WAVE", "fmt ", "data"]);
  assert.equal(view.getUint32(4, true), 42);
  assert.equal(view.getUint32(24, true), 22050);
  assert.equal(view.getUint32(28, true), 44100);
  assert.equal(view.getUint32(40, true), 6);
  assert.equal(view.getInt16(48, true), 3);
});

test("la conversion ne laisse aucune trace entre les blocs", () => {
  const tone = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i * 0.05));
  const convert = (size) => {
    const resample = createResampler(44100);
    const output = [];
    for (let i = 0; i < tone.length; i += size) {
      output.push(...resample(tone.slice(i, i + size), 48000));
    }
    return output;
  };
  const [whole, cut] = [convert(tone.length), convert(4096)];
  assert.equal(cut.length, whole.length);
  assert.ok(cut.every((sample, i) => Math.abs(sample - whole[i]) < 1e-6));
});

test("le débit du micro change en route : la durée et la hauteur restent justes", () => {
  const resample = createResampler(44100);
  const second = (rate) => new Float32Array(rate).fill(0.5);
  assert.ok(Math.abs(resample(second(48000), 48000).length - 44100) <= 1);
  assert.ok(Math.abs(resample(second(24000), 24000).length - 44100) <= 2);
  assert.equal(resample(second(44100), 44100).length, 44100);
});

test("la conversion garde la durée et le niveau, sans trou entre les blocs", () => {
  const resample = createResampler(16000);
  const block = new Float32Array(4096).fill(0.5);
  const output = Array.from({ length: 12 }, () => resample(block, 48000)).flat();
  assert.ok(Math.abs(output.length - (12 * 4096) / 3) <= 1);
  assert.ok(output.slice(100).every((sample) => Math.abs(sample - 0.5) < 0.001));
});
