/** Accordeur : fréquence d'un son et note visée (src/js/features/tools/pitch.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { comparePitch, detectPitch } from "../../src/js/features/tools/pitch.js";
import { TUNINGS } from "../../src/js/features/tools/tunings.js";

const SAMPLE_RATE = 48000;
const createSound = (frequency, level = 0.2) =>
  Float32Array.from({ length: 4096 }, (_, index) => {
    const phase = (2 * Math.PI * frequency * index) / SAMPLE_RATE;
    return level * (Math.sin(phase) + 0.5 * Math.sin(2 * phase));
  });

test("trouve la fréquence, du violoncelle au mi aigu", () => {
  for (const frequency of [65.4, 110, 196, 293.7, 440, 659.3]) {
    const found = detectPitch(createSound(frequency), SAMPLE_RATE, 0.006);
    assert.ok(Math.abs(found - frequency) < frequency * 0.001, `${frequency} : ${found}`);
  }
});

test("rien pour un son trop faible, ou pour du bruit", () => {
  assert.equal(detectPitch(createSound(440, 0.0001), SAMPLE_RATE, 0.006), 0);
  let seed = 1;
  const noise = Float32Array.from({ length: 4096 }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  });
  assert.equal(detectPitch(noise, SAMPLE_RATE, 0.006), 0);
});

test("en chromatique, vise la note la plus proche", () => {
  const pitch = comparePitch(445, 440, []);
  assert.equal(`${pitch.name} ${pitch.letter}${pitch.octave}`, "La A4");
  assert.equal(Math.round(pitch.cents), 20);
  assert.equal(pitch.isInTune, false);
  assert.equal(pitch.stringIndex, -1);
});

test("au violon, vise la corde en quinte juste", () => {
  const pitch = comparePitch(660, 440, TUNINGS.fid.strings);
  assert.equal(pitch.letter, "E");
  assert.equal(pitch.stringIndex, 3);
  assert.equal(pitch.isInTune, true);
  assert.ok(Math.abs(pitch.targetFrequency - 660) < 0.01);
});

test("loin des cordes, revient à la note la plus proche", () => {
  const pitch = comparePitch(100, 440, TUNINGS.fid.strings);
  assert.equal(pitch.stringIndex, -1);
  assert.equal(pitch.letter, "G");
});
