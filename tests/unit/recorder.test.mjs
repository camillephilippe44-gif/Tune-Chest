/** Dictaphone : calculs sans écran (js/features/recorder/ et js/shared/audio/). */
import assert from "node:assert/strict";
import { test } from "node:test";

const load = (path) => import(`../../src/js/features/recorder/${path}.js`);
const format = await load("format");
const { getBaseName, nameWithTitles } = await load("recognition/names");
const segments = await load("recognition/segments");
const { parseWavHeader } = await load("audio/wav");
const { indexAac, indexMp3 } = await load("audio/frames");
const { speedUp, stretchTime } = await load("audio/stretch");
const { changeZoom, getView, toTime, toX } = await load("player/waveform/view");
const { createState, forgetState, getPitch, getState } = await load("player/state");
const { keepMelody } = await import("../../src/js/shared/audio/band-filter.js");
const { findMelodicWindow } = await import("../../src/js/shared/audio/melodic-window.js");

const storedSounds = await load("storage/stored-sounds");

const RATE = 16000;
const createTone = (hertz, seconds, level = 0.4) =>
  Float32Array.from(
    { length: RATE * seconds },
    (_, index) => level * Math.sin((2 * Math.PI * hertz * index) / RATE),
  );
const getHighest = (samples) => samples.reduce((top, one) => Math.max(top, Math.abs(one)), 0);
const countCycles = (samples) =>
  samples.filter((sample, index) => index && samples[index - 1] < 0 && sample >= 0).length;

test("durées, tailles et extensions", () => {
  assert.equal(format.formatDuration(187.4), "3:07");
  assert.equal(format.formatDuration(undefined), "0:00");
  assert.equal(format.formatSize(300), "1 ko");
  assert.equal(format.formatSize(5.2 * 1048576), "5.2 Mo");
  assert.equal(format.formatSize(14.4 * 1048576), "14 Mo");
  assert.equal(format.getFileExtension({ mime: "audio/mpeg" }), "mp3");
  assert.equal(format.getFileExtension({ mime: "audio/mp4" }), "m4a");
});

test("nom complété par les morceaux, sans doublon", () => {
  assert.equal(nameWithTitles("Session — Ancien", ["A", "B", "A"]), "Session — A, B");
  assert.equal(nameWithTitles("Pub", ["A", "B", "C", "D", "E"]), "Pub — A, B, C, D…");
  assert.equal(nameWithTitles("Pub — A", []), "Pub");
  assert.equal(getBaseName("Pub — A, B"), "Pub");
});

test("passages joués : silence court toléré, bruit bref écarté", () => {
  const play = (seconds) => new Array(seconds).fill(0.2);
  const silence = (seconds) => new Array(seconds).fill(0.001);
  const levels = [...play(30), ...silence(4), ...play(30), ...silence(20), ...play(8)];
  assert.deepEqual(segments.findPassages(levels), [[0, 64]]);
  assert.deepEqual(segments.findPassages([]), []);
});

test("fenêtres de 30 secondes dans chaque passage", () => {
  assert.deepEqual(segments.createWindows([[0, 64]]), [
    { s: 0, a: 4, b: 34 },
    { s: 0, a: 39, b: 64 },
  ]);
  assert.deepEqual(segments.createWindows([[10, 31]]), [{ s: 0, a: 10, b: 31 }]);
});

test("pistes : un morceau reconnu de suite n'en fait qu'une", () => {
  const found = (key, percent) => [{ k: key, title: key, p: percent }];
  const windows = [
    { s: 0, a: 4, c: found("x", 80) },
    { s: 0, a: 39, c: found("x", 90) },
    { s: 0, a: 74, c: found("y", 60) },
    { s: 0, a: 109, c: found("z", 40) },
  ];
  const tracks = segments.createTracks([[0, 140]], windows);
  assert.deepEqual(
    tracks.map(({ lab, a, b }) => [lab, a, b]),
    [
      ["x", 0, 74],
      ["y", 74, 109],
      ["?", 109, 140],
    ],
  );
  assert.equal(tracks[0].c[0].p, 90);
  assert.equal(segments.countRecognized(tracks), 2);
});

test("en-tête WAV : débit et début du son, même après un bloc d'infos", () => {
  const view = new DataView(new ArrayBuffer(64));
  const write = (offset, text) =>
    [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  write(0, "RIFF");
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint32(24, 22050, true);
  write(36, "LIST");
  view.setUint32(40, 4, true);
  write(48, "data");
  const { sampleRate, dataOffset } = parseWavHeader(view.buffer);
  assert.deepEqual([sampleRate, dataOffset], [22050, 56]);
});

test("trames MP3 et AAC repérées une par une", () => {
  // MPEG 1, 128 kbit/s, 44 100 Hz : 417 octets par trame.
  const mp3 = new Uint8Array(417 * 3);
  for (let start = 0; start < mp3.length; start += 417) mp3.set([0xff, 0xfb, 0x90, 0xc0], start);
  const index = indexMp3(mp3);
  assert.equal(index.sampleRate, 44100);
  assert.equal(index.samplesPerFrame, 1152);
  assert.deepEqual([...index.positions].slice(0, 3), [0, 417, 834]);

  // AAC, 22 050 Hz : 100 octets par trame.
  const aac = new Uint8Array(300);
  for (let start = 0; start < 300; start += 100) {
    aac.set([0xff, 0xf1, 0x5c, 0x40, 100 >> 3, (100 & 7) << 5, 0], start);
  }
  assert.equal(indexAac(aac).sampleRate, 22050);
  assert.deepEqual([...indexAac(aac).positions].slice(0, 3), [0, 100, 200]);
});

test("ralenti : deux fois plus long, à la même hauteur", async () => {
  const tone = createTone(440, 1);
  const slow = await stretchTime(tone, RATE, 2);
  assert.ok(Math.abs(slow.length / tone.length - 2) < 0.1);
  const middle = slow.slice(RATE / 2, RATE * 1.5);
  assert.ok(Math.abs(countCycles(middle) - 440) < 5, `${countCycles(middle)} Hz`);
  assert.ok(Math.abs(speedUp(tone, 2).length - RATE / 2) < 4);
});

test("filtre de la mélodie : basses coupées, volume remonté", () => {
  const bass = keepMelody(createTone(80, 0.5, 0.9), RATE);
  const melody = keepMelody(createTone(880, 0.5, 0.9), RATE);
  const mixed = keepMelody(createTone(880, 0.5, 0.05), RATE);
  assert.ok(getHighest(melody) > 0.7);
  assert.ok(getHighest(mixed) > 0.49);
  assert.ok(bass.length === melody.length);
});

test("fenêtre mélodique : évite les sauts et les notes trop courtes", () => {
  const noise = Array.from({ length: 30 }, (_, index) => ({ p: index % 2 ? 90 : 50, d: 0.02 }));
  const tune = Array.from({ length: 30 }, (_, index) => ({ p: 60 + (index % 5), d: 0.2 }));
  assert.equal(findMelodicWindow([...noise, ...tune]), 30);
  assert.equal(findMelodicWindow(tune), 0);
});

test("zoom de la forme d'onde : la vue suit la lecture sans dépasser la fin", () => {
  const { zoom } = createState();
  changeZoom(zoom, 4, { duration: 100, time: 50 });
  assert.deepEqual({ ...zoom }, { factor: 4, start: 37.5 });
  const view = getView(zoom, { duration: 100, time: 99, isFollowing: true });
  assert.deepEqual(view, { start: 75, length: 25 });
  assert.equal(toTime(toX(80, view, 300), view, 300), 80);
});

test("un son relu de la base est copié avant d'être réécrit, partout où il sert", async () => {
  const { copyStoredSounds, markAsStored, onSoundCopied } = storedSounds;
  const blob = new Blob(["son d'origine"], { type: "audio/mpeg" });
  const inList = { id: "r1", blob };
  const inPlayer = { id: "r1", blob: new Blob([blob], { type: blob.type }) };
  const other = { id: "r2", blob: new Blob(["autre"]) };
  [inList, inPlayer, other].forEach(markAsStored);
  const untouched = other.blob;
  const announced = [];
  onSoundCopied(({ id }) => announced.push(id));

  const announceCopies = await copyStoredSounds(inList);
  assert.notEqual(inList.blob, blob);
  assert.equal(inList.blob.type, "audio/mpeg");
  assert.equal(await inList.blob.text(), "son d'origine");
  assert.deepEqual(announced, []);
  announceCopies();
  assert.equal(inPlayer.blob, inList.blob);
  assert.equal(other.blob, untouched);
  assert.deepEqual(announced, ["r1"]);

  const copy = inList.blob;
  (await copyStoredSounds(inList))();
  assert.equal(inList.blob, copy, "une copie n'est pas recopiée");
});

test("un son illisible empêche la réécriture ; la sauvegarde d'une coupe est copiée aussi", async () => {
  const { copyStoredSounds, markAsStored } = storedSounds;
  const lost = new Blob(["perdu"]);
  lost.slice = () => ({ arrayBuffer: () => Promise.reject(new Error("NotFoundError")) });
  const broken = { id: "r3", blob: lost };
  markAsStored(broken);
  await assert.rejects(copyStoredSounds(broken));
  assert.equal(broken.blob, lost);

  const backup = new Blob(["avant la coupe"]);
  const trimmed = { id: "r4", blob: new Blob(["coupé"]), bak: { blob: backup } };
  markAsStored(trimmed);
  await copyStoredSounds(trimmed);
  assert.notEqual(trimmed.bak.blob, backup);
  assert.equal(await trimmed.bak.blob.text(), "avant la coupe");
});

test("enregistrement resté sur un appareil disparu : sa fiche peut être retirée", async () => {
  const { findCard, forgetCard, listCards } =
    await import("../../src/js/features/recorder/devices/shared-cards.js");
  listCards().push({ id: "fantome", hs: ["ancien-iphone"] }, { id: "autre", hs: ["ipad"] });
  forgetCard("fantome");
  assert.equal(findCard("fantome"), undefined);
  assert.ok(findCard("autre"));
});

test("lecteurs ouverts ensemble : chacun garde ses réglages et sa section", () => {
  const first = getState("a");
  first.settings.semitones = 12;
  first.loop.start = 3;
  assert.equal(getPitch(first.settings), 2);
  assert.equal(getPitch(getState("b").settings), 1);
  assert.equal(getState("b").loop.start, null);
  assert.equal(getState("a"), first);
  forgetState("a");
  assert.equal(getState("a").loop.start, null);
});
