/** Vraies notes des instruments (shared/playback/samples.js) et leurs fichiers (src/sounds/). */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { INSTRUMENTS } from "../../src/js/shared/playback/instruments.js";
import {
  createLoop,
  findNearestNote,
  findStart,
  readSoundFile,
} from "../../src/js/shared/playback/samples.js";

const SAMPLE_RATE = 44100;
const FOLDER = new URL("../../src/sounds/", import.meta.url);

const createBuffer = (samples) => ({ sampleRate: SAMPLE_RATE, getChannelData: () => samples });

function readFile(id) {
  const file = fs.readFileSync(new URL(`${id}.bin`, FOLDER));
  return readSoundFile(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
}

test("chaque instrument enregistré a son fichier, léger et complet", () => {
  const recorded = Object.keys(INSTRUMENTS).filter((id) => INSTRUMENTS[id].recording);
  assert.equal(recorded.length, 10);
  for (const id of recorded) {
    const { files, seconds } = readFile(id);
    assert.ok(seconds > 1 && files.length >= 10, id);
    assert.ok(fs.statSync(new URL(`${id}.bin`, FOLDER)).size < 500_000, id);
    for (const { pitch, mp3 } of files) {
      assert.ok(pitch > 30 && pitch < 100 && mp3.byteLength > 5000, id);
    }
  }
});

test("la note enregistrée la plus proche", () => {
  const notes = [{ pitch: 55 }, { pitch: 57.95 }, { pitch: 61 }];
  assert.equal(findNearestNote(notes, 57).pitch, 57.95);
  assert.equal(findNearestNote(notes, 40).pitch, 55);
  assert.equal(findNearestNote(notes, 90).pitch, 61);
});

test("le silence ajouté par le MP3 est sauté", () => {
  const samples = new Float32Array(SAMPLE_RATE).fill(0.001, 0, 2000).fill(0.5, 2000);
  assert.ok(Math.abs(findStart(createBuffer(samples)) - (2000 / SAMPLE_RATE - 0.002)) < 1e-6);
});

test("la boucle d'un son tenu reprend sans saut", () => {
  const samples = Float32Array.from({ length: 2 * SAMPLE_RATE }, (_, index) =>
    Math.sin((index * 2 * Math.PI * 443.7) / SAMPLE_RATE),
  );
  const { start, end } = createLoop(createBuffer(samples), 0, 2);
  const first = Math.round(start * SAMPLE_RATE);
  const last = Math.round(end * SAMPLE_RATE);
  const usualStep = (2 * Math.PI * 443.7) / SAMPLE_RATE;
  assert.ok(Math.abs(samples[first] - samples[last - 1]) < usualStep * 1.1);
});
