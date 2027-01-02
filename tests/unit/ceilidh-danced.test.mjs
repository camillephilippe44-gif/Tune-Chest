/** Tempi des figures, et un set joué comme au céilí. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import { listDanced, listRanges } from "../../src/js/features/ceilidh/model/danced.js";
import { getTempo, setTempo } from "../../src/js/features/ceilidh/model/tempos.js";
import { findDancedStart, listDancedTurns } from "../../src/js/features/training/program.js";
import { arrangeEvents } from "../../src/js/shared/playback/events.js";

const units = ["A", "A′", "B", "B′"].map((name) => ({ name, bars: 8 }));

test("chaque rythme a son tempo, certaines danses le leur", () => {
  assert.equal(getTempo({ r: "reel" }, "Moycullen Set"), 118);
  assert.equal(getTempo({ r: "reel" }, "Clare Lancers set"), 120);
  assert.equal(getTempo({ r: "jig" }, "Clare Lancers set"), 136);
  assert.equal(getTempo({ r: "waltz" }, ""), 150);
});

test("un tempo choisi reste, et s'efface s'il redevient l'habituel", () => {
  const figure = { r: "reel" };
  setTempo(figure, "", 112);
  assert.equal(getTempo(figure, ""), 112);
  setTempo(figure, "", 118);
  assert.deepEqual(figure, { r: "reel" });
  setTempo(figure, "", "");
  assert.deepEqual(figure, { r: "reel" });
  setTempo(figure, "", 9999);
  assert.equal(figure.v, 240);
});

test("les parties enlevées ne sont pas jouées", () => {
  assert.equal(listRanges(units, [], 1), null);
  assert.deepEqual(listRanges(units, [2, 3], 1), [{ start: 0, end: 16 }]);
  assert.deepEqual(listRanges(units, [0, 1], 1), [{ start: 16, end: undefined }]);
  assert.deepEqual(listRanges(units, [1], 0.75), [
    { start: 0, end: 6 },
    { start: 12, end: undefined },
  ]);
});

test("un set joué d'un trait : tours, figures et tempi", () => {
  const abc = `X:1\nT:Vent\nR:reel\nM:4/4\nL:1/8\nK:G\n${"GABc dedB|".repeat(32)}`;
  const tune = { id: "1", title: "Vent", rhythm: "reel", bars: 32, parts: 2, abc };
  app.findTune = (id) => (String(id) === "1" ? tune : undefined);
  const items = [
    { id: "1", k: 2, p: [[], [2, 3]], b: -16 },
    { t: "Sans partition", k: 2 },
  ];
  const pieces = listDanced({ name: "S", figs: [{ r: "reel", bars: 48, items }] });
  assert.equal(pieces.length, 1);
  assert.equal(pieces[0].tempo, 118);
  const turns = listDancedTurns(pieces);
  assert.deepEqual(
    turns.map(({ time, cut }) => [time, cut]),
    [
      [0, null],
      [1, { start: 0, end: 16 }],
    ],
  );
  assert.deepEqual(findDancedStart(turns, { piece: 0, time: 20 }), { index: 0, time: 20 });
});

test("toucher une note jouée seulement au deuxième passage commence là", () => {
  const turns = listDancedTurns([{ turns: [[{ start: 0, end: 8 }, { start: 16 }]] }]);
  assert.deepEqual(findDancedStart(turns, { piece: 0, time: 17 }), { index: 1, time: 1 });
  assert.deepEqual(findDancedStart(turns, { piece: 0, time: 9 }), { index: 0, time: 0 });
});

/** Une note par mesure, avec une levée. */
const score = (bars, pickup = 0) => ({
  tracks: [
    [
      ...(pickup ? [{ cmd: "note", start: 0, duration: pickup, pitch: 50 }] : []),
      ...Array.from({ length: bars }, (_, bar) => ({
        cmd: "note",
        start: pickup + bar,
        duration: bar === bars - 1 ? 1 - pickup : 1,
        pitch: 60 + bar,
      })),
    ],
  ],
  swing: (time) => time,
  barLength: 1,
  pickup,
});

test("un tour raccourci s'enchaîne en mesure, et les figures sont séparées", () => {
  const scores = [score(4), score(4), score(4)];
  const { starts, length } = arrangeEvents({
    scores,
    repeats: 1,
    cuts: [null, { start: 0, end: 2 }, null],
    rests: [null, 3, null],
  });
  assert.deepEqual(starts, [0, 4, 9]);
  assert.equal(length, 13);
  const lifted = arrangeEvents({
    scores: [score(4, 0.25), score(4, 0.25)],
    repeats: 1,
    cuts: [{ start: 0, end: 2 }, null],
  });
  assert.deepEqual(lifted.starts, [0, 2]);
});
