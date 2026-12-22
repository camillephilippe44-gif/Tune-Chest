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

test("la conversion garde la durée et le niveau, sans trou entre les blocs", () => {
  const resample = createResampler(16000);
  const block = new Float32Array(4096).fill(0.5);
  const output = Array.from({ length: 12 }, () => resample(block, 48000)).flat();
  assert.ok(Math.abs(output.length - (12 * 4096) / 3) <= 1);
  assert.ok(output.slice(100).every((sample) => Math.abs(sample - 0.5) < 0.001));
});
