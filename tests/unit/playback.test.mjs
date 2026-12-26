/** Lecture : ordre des notes, boucles, décompte et balancement (src/js/shared/playback/). */
import assert from "node:assert/strict";
import test from "node:test";
import { arrangeEvents, createCountIn, ENDLESS } from "../../src/js/shared/playback/events.js";
import { createSwing } from "../../src/js/shared/playback/swing.js";

const EIGHTH = 1 / 8;
const straight = (time) => time;
const note = (start, duration = 0.25) => ({ cmd: "note", start, duration, pitch: 60 });
const createScore = (extra) => ({ tracks: [[note(0), note(0.75)]], swing: straight, ...extra });
const getTimes = ({ events }) => events.map(({ time }) => time);

test("deux débuts sont séparés par un court silence", () => {
  const arrangement = arrangeEvents({
    scores: [createScore(), createScore()],
    chords: [],
    repeats: 1,
    pause: 0.25,
  });
  assert.deepEqual(arrangement.starts, [0, 1.25]);
  assert.deepEqual(getTimes(arrangement), [0, 0.75, 1.25, 2]);
  assert.equal(arrangement.length, 2.25);
  assert.equal(arrangement.loopLength, 0);
});

const arrangePair = (first, second) =>
  arrangeEvents({ scores: [first, second], chords: [], repeats: 1 });

test("les morceaux d'une suite s'enchaînent sans silence, en mesure", () => {
  const full = createScore({ barLength: 1 });
  assert.deepEqual(arrangePair(full, full).starts, [0, 1]);
  // La levée du suivant prend la place de la fin de la dernière mesure.
  const withPickup = createScore({ barLength: 1, pickup: 0.125 });
  assert.deepEqual(arrangePair(full, withPickup).starts, [0, 0.875]);
  assert.equal(arrangePair(full, withPickup).events[1].duration, 0.125);
  // Dernière mesure raccourcie de la levée : le suivant, sans levée, attend la barre.
  const short = createScore({ barLength: 0.875, pickup: 0.125, tracks: [[note(0), note(0.5)]] });
  assert.deepEqual(arrangePair(short, createScore({ barLength: 0.875 })).starts, [0, 1]);
});

test("plusieurs tours : tout est rejoué, accords compris", () => {
  const chords = [{ time: 0.5, duration: 0.5, chord: [[48, 0.1]] }];
  const arrangement = arrangeEvents({ scores: [createScore()], chords, repeats: 2 });
  assert.deepEqual(getTimes(arrangement), [0, 0.5, 0.75, 1, 1.5, 1.75]);
  assert.equal(arrangement.loopLength, 1);
});

test("en boucle, un tour s'enchaîne sans silence", () => {
  const { loopLength, length } = arrangeEvents({
    scores: [createScore()],
    chords: [],
    repeats: ENDLESS,
  });
  assert.equal(loopLength, 1);
  assert.ok(length >= 60);
});

test("les accords d'un morceau sont décalés avec lui", () => {
  const chords = [{ time: 0, duration: 1, chord: [[48, 0.1]] }];
  const { events } = arrangeEvents({
    scores: [createScore(), createScore({ chords })],
    chords: [],
    repeats: 1,
  });
  assert.equal(events.find(({ chord }) => chord).time, 1);
});

test("décompte : quatre temps avant le départ, le premier accentué", () => {
  const clicks = createCountIn("M:4/4", 4, 2);
  assert.deepEqual(
    clicks.map(({ time, click }) => [time, click]),
    [
      [1, "strong"],
      [1.25, "weak"],
      [1.5, "weak"],
      [1.75, "weak"],
    ],
  );
  assert.equal(createCountIn("M:6/8", 4, 0)[3].time, -3 * EIGHTH);
  assert.deepEqual(createCountIn("M:4/4", 0, 0), []);
});

test("balancement : seulement les hornpipes en automatique, sur la croche faible", () => {
  assert.equal(createSwing("R:reel\nM:4/4", "auto")(EIGHTH), EIGHTH);
  const hornpipe = createSwing("R:hornpipe\nM:4/4", "auto");
  assert.equal(hornpipe(0), 0);
  assert.ok(Math.abs(hornpipe(EIGHTH) - 1.33 * EIGHTH) < 1e-9);
  const jig = createSwing("R:jig\nM:6/8", "3");
  assert.ok(jig(EIGHTH) > EIGHTH && jig(2 * EIGHTH) > 2 * EIGHTH);
  assert.equal(jig(3 * EIGHTH), 3 * EIGHTH);
});
