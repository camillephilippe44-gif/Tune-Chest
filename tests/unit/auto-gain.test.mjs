/** Volume automatique : son trop faible, choc, pause entre deux morceaux, arrêt automatique. */
import assert from "node:assert/strict";
import test from "node:test";
import { createStopRule } from "../../src/js/features/recognition/recording/stop-rule.js";
import { findPassages } from "../../src/js/features/recorder/recognition/segments.js";
import { createAutoGain, MAX_GAIN, raiseVolume } from "../../src/js/shared/audio/auto-gain.js";

const RATE = 16000;
const BLOCK = 1600;
const createTone = (volume, seconds) =>
  Float32Array.from({ length: seconds * RATE }, (_, i) => volume * Math.sin(i * 0.17));
const findPeak = (samples) => samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);

/** Passe un son bloc par bloc ; rend la crête du dernier bloc. */
function record(autoGain, samples) {
  let last = [];
  for (let i = 0; i < samples.length; i += BLOCK) {
    last = autoGain.process(samples.slice(i, i + BLOCK), RATE);
    assert.ok(findPeak(last) <= 1);
  }
  return findPeak(last);
}

test("un son faible est remonté, un son fort n'est pas touché", () => {
  assert.ok(Math.abs(findPeak(raiseVolume(createTone(0.03, 3))) - 0.7) < 0.02);
  const loud = createTone(0.8, 1);
  assert.equal(raiseVolume(loud), loud);
  assert.equal(findPeak(raiseVolume(new Float32Array(RATE))), 0);
});

test("un choc n'empêche pas de remonter la musique", () => {
  const samples = createTone(0.03, 5);
  samples.fill(0.9, 100, 900);
  const raised = raiseVolume(samples);
  assert.ok(findPeak(raised.slice(RATE)) > 0.6);
  assert.ok(findPeak(raised) <= 1);
});

test("pendant l'enregistrement : le volume monte en quelques secondes, puis redescend", () => {
  const autoGain = createAutoGain();
  assert.ok(record(autoGain, createTone(0.03, 4)) > 0.6);
  assert.ok(record(autoGain, createTone(0.9, 1)) < 0.95);
  assert.equal(autoGain.getGain(), 1);
});

test("le souffle ne monte pas pendant une pause", () => {
  const autoGain = createAutoGain();
  record(autoGain, createTone(0.2, 6));
  const gain = autoGain.getGain();
  record(autoGain, createTone(0.004, 30));
  assert.equal(autoGain.getGain(), gain);
});

test("le gain reste dans ses limites, et repart de celui du téléphone", () => {
  assert.equal(createAutoGain(500).getGain(), MAX_GAIN);
  assert.equal(createAutoGain(6).getGain(), 6);
  assert.equal(createAutoGain(6).hasHeardMusic(), false);
});

test("une musique faible après un choc n'est pas prise pour du silence", () => {
  const shouldStop = createStopRule();
  for (let time = 0; time < 30; time += 1 / 60) {
    const level = time < 0.05 ? 0.06 : 0.004;
    assert.equal(shouldStop(level, time), false, `arrêt à ${time} s`);
  }
});

test("un enregistrement très faible a quand même ses passages joués", () => {
  const levels = Array.from({ length: 90 }, (_, second) => (second < 40 ? 0.004 : 0.0003));
  assert.deepEqual(findPassages(levels), [[0, 40]]);
});
