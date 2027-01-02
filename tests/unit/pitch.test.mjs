/** Accordeur : fréquence d'un son et note visée (src/js/features/tools/pitch.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  FIRST_BACKGROUND,
  followBackground,
  getThreshold,
} from "../../src/js/features/tools/background.js";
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

test("l'harmonique de la 12e case vise sa corde, une octave plus haut", () => {
  const violin = comparePitch(392, 440, TUNINGS.fid.strings);
  assert.deepEqual([violin.stringIndex, violin.isHarmonic, violin.octave], [0, true, 4]);
  const open = comparePitch(196, 440, TUNINGS.fid.strings);
  assert.deepEqual([open.stringIndex, open.isHarmonic], [0, false]);
  assert.ok(Math.abs(open.cents - violin.cents) < 0.1);
});

test("une corde détendue n'est pas prise pour l'harmonique d'une autre", () => {
  const pitch = comparePitch(587.3 * 2 ** (1 / 12), 440, TUNINGS.fid.strings);
  assert.equal(pitch.stringIndex, 3);
});

test("la corde à vide qui résonne un peu ne fausse pas l'harmonique", () => {
  const sound = createSound(164.8).map(
    (sample, index) => sample + 0.03 * Math.sin((2 * Math.PI * 82.4 * index) / SAMPLE_RATE + 1),
  );
  assert.ok(Math.abs(detectPitch(sound, SAMPLE_RATE, 0.006) - 164.8) < 0.2);
});

test("une note forte ne cache pas l'harmonique douce qui suit", () => {
  let background = FIRST_BACKGROUND;
  for (let count = 0; count < 400; count++) background = followBackground(background, 0.05, true);
  assert.ok(getThreshold(background) < 0.005);
  for (let count = 0; count < 400; count++) background = followBackground(background, 0.05, false);
  assert.equal(getThreshold(background), 0.006);
});
