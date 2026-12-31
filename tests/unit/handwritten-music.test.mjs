/** Musique écrite au stylet : lecture des traits, puis écriture en ABC. */
import assert from "node:assert/strict";
import test from "node:test";
import { readMusic } from "../../src/js/features/scores/editor/handwriting/read-music.js";
import { writeMusic } from "../../src/js/features/scores/editor/handwriting/write-music.js";

const ellipse = (x, y, turns = 1, size = 1) =>
  Array.from({ length: 24 * turns + 1 }, (_, index) => {
    const angle = (index / 24) * 2 * Math.PI;
    const reach = turns > 1 ? size * (1 - index / (24 * turns)) : size;
    return [x + Math.cos(angle) * 0.65 * reach, y + Math.sin(angle) * 0.45 * reach];
  });
const filled = (x, y) => ellipse(x, y, 3);
const line = (...points) => points;
const stemUp = (x, y) => line([x + 0.6, y], [x + 0.65, y - 3.2]);
const read = (...strokes) =>
  readMusic(strokes).items.map(({ heads, length, isJoined, isBar }) =>
    isBar
      ? "|"
      : `${heads.map((y) => Math.round(y * 2) / 2)}:${length.join("/")}${isJoined ? "+" : ""}`,
  );

test("ronde, blanche, noire, croche, noire pointée", () => {
  assert.deepEqual(read(ellipse(2, 2)), ["2:1/1"]);
  assert.deepEqual(read(ellipse(2, 3), stemUp(2, 3)), ["3:1/2"]);
  assert.deepEqual(read(filled(2, 3), stemUp(2, 3)), ["3:1/4"]);
  const flag = line([2.65, -0.2], [3.1, 0.4], [3.3, 1.1]);
  assert.deepEqual(read(filled(2, 3), stemUp(2, 3), flag), ["3:1/8"]);
  assert.deepEqual(read(filled(2, 3), stemUp(2, 3), ellipse(3.4, 3, 1, 0.15)), ["3:3/8"]);
});

test("queue vers le bas, deux croches reliées, barre de mesure", () => {
  assert.deepEqual(read(filled(2, 1), line([1.4, 1], [1.4, 4.2])), ["1:1/4"]);
  const beam = line([2.6, -0.2], [6.7, -0.7]);
  const strokes = [filled(2, 3), stemUp(2, 3), filled(6, 2.5), stemUp(6, 2.5), beam];
  assert.deepEqual(read(...strokes, line([9, -0.1], [9.1, 4.1])), ["3:1/8+", "2.5:1/8", "|"]);
});

test("une noire d'un seul geste, et deux croches sans lever le stylet", () => {
  assert.deepEqual(read([...filled(2, 3), ...stemUp(2, 3)]), ["3:1/4"]);
  const both = [
    [2.6, 3],
    [2.65, -0.2],
    [6.6, -0.5],
    [6.6, 2.5],
  ];
  assert.deepEqual(read(filled(2, 3), filled(6, 2.5), both), ["3:1/8+", "2.5:1/8"]);
});

const score = (abc, notes = []) => ({ abc, notes, meter: { num: 4, den: 4 } });
const note = (x, pitch, length, isJoined = false) => ({ x, pitches: [pitch], length, isJoined });

test("les notes s'écrivent à leur place ; à la fin, la mesure se ferme toute seule", () => {
  const head = "X:1\nM:4/4\nL:1/8\nK:G";
  const four = [4, 6, 8, 6].map((pitch, index) => note(index, pitch, [1, 4]));
  assert.equal(writeMusic(score(head), four, []).abc, `${head}\nG2 B2 d2 B2 | `);
  const joined = [note(1, 4, [1, 8], true), note(2, 6, [1, 8])];
  assert.equal(writeMusic(score(head), joined, []).abc, `${head}\nGB `);
  const abc = "K:G\nG2 B2|";
  const places = [
    { x: 1, start: 4, position: 6 },
    { x: 5, start: 7, position: 9 },
    { x: 8, start: 9, position: 10, isBar: true },
  ];
  assert.equal(writeMusic(score(abc), [note(3, 5, [1, 4])], places).abc, "K:G\nG2 A2  B2|");
  assert.equal(writeMusic(score(abc), [{ x: 9, isBar: true }], places).abc, undefined);
});
