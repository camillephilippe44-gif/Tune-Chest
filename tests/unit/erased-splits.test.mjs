/** Griffonner sur un trait de découpage l'enlève (shared/music/erased-splits.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { splitBar } from "../../src/js/shared/music/bar-places.js";
import { getBeats } from "../../src/js/shared/music/drawn-splits.js";
import { eraseLines, isScribble, mergeBar } from "../../src/js/shared/music/erased-splits.js";

const cut = (shape) => splitBar([], getBeats(shape)).bar;
/** Zigzag autour d'un point de la case. */
const scribble = (x, y, size = 0.25) =>
  Array.from({ length: 7 }, (_, index) => [
    x + (index % 2 ? size : -size),
    y + (index / 6 - 0.5) * 2 * size,
  ]);
const erase = (shape, stroke, options = {}) =>
  eraseLines(cut(shape), stroke, { isSlanted: true, ...options });

test("un griffonnage, pas un trait, un angle ni une croix d'un seul geste", () => {
  const toPixels = (stroke) => stroke.map(([x, y]) => [x * 80, y * 45]);
  assert.equal(isScribble(toPixels(scribble(0, 0))), true);
  const strokes = [
    [
      [-0.8, -0.8],
      [0.8, 0.8],
    ],
    [
      [0.8, 0.8],
      [0, 0],
      [0.8, -0.8],
    ],
    [
      [-0.8, 0.8],
      [0.8, -0.8],
      [0.8, 0.8],
      [-0.8, -0.8],
    ],
    [
      [0, 0.9],
      [0, 0],
      [-0.8, -0.8],
      [0, 0],
      [0.8, -0.8],
    ],
  ];
  for (const stroke of strokes) assert.equal(isScribble(toPixels(stroke)), false);
});

test("une diagonale rayée, au milieu ou sur un bout, disparaît", () => {
  assert.equal(erase("1/2,1/2", scribble(0, 0, 0.4)), "1");
  assert.equal(erase("1/2,1/2", scribble(0.6, 0.6)), "1");
});

test("au centre, là où les traits se rejoignent, tous s'en vont", () => {
  const upright = Array.from({ length: 8 }, (_, index) => [
    index % 2 ? 0.1 : -0.1,
    0.2 - index * 0.06,
  ]);
  assert.equal(erase("1/2,1/2", upright), "1");
  assert.equal(erase("1/4,1/4,1/4,1/4", upright), "1");
});

test("à côté des traits, rien ne change", () => {
  assert.equal(erase("1/2,1/2", scribble(-0.7, 0.7, 0.15)), null);
  assert.equal(erase("1", scribble(0, 0)), null);
});

test("une branche rayée laisse les autres traits", () => {
  assert.equal(erase("1/4,1/4,1/4,1/4", scribble(-0.6, 0.6)), "1/2,1/4,1/4");
  assert.equal(erase("1/4,1/4,1/4,1/4", scribble(0.6, -0.6)), "1/4,1/4,1/2");
  assert.equal(erase("1/2,1/4,1/4", scribble(0.6, -0.6)), "1/2,1/2");
  assert.equal(erase("1/4,1/4,1/4,1/4", scribble(0, 0, 0.8)), "1");
});

test("dans l'autre sens de lecture, les traits rayés sont ceux qu'on voit", () => {
  const options = { isCounterclockwise: true };
  assert.equal(erase("1/4,1/2,1/4", scribble(-0.6, -0.6), options), null);
  assert.equal(erase("1/4,1/2,1/4", scribble(0.6, 0.6), options), "1/2,1/2");
});

test("le trait entre le dernier temps et le premier reste tant que la mesure est découpée", () => {
  const quarters = "1/4,1/4,1/4,1/4";
  assert.equal(erase(quarters, scribble(-0.6, -0.6)), quarters);
  assert.equal(erase(quarters, scribble(0.6, 0.6), { isCounterclockwise: true }), quarters);
});

test("traits verticaux : on enlève celui qu'on raye", () => {
  const options = { isSlanted: false };
  assert.equal(erase("1/2,1/2", scribble(0, 0), options), "1");
  assert.equal(erase("1/4,1/4,1/4,1/4", scribble(0.5, 0, 0.2), options), "1/4,1/4,1/2");
  assert.equal(erase("1/4,1/4,1/4,1/4", scribble(-0.5, 0, 0.2), options), "1/2,1/4,1/4");
});

test("chaque place garde son accord, sinon le premier de ceux qu'on réunit", () => {
  assert.deepEqual(mergeBar(["D", "G", "A", "B"], "1/2,1/4,1/4"), ["D", "%", "A", "B"]);
  assert.deepEqual(mergeBar(["D", "G"], "1"), ["D"]);
  assert.deepEqual(mergeBar(["", "G"], "1"), ["G"]);
  assert.deepEqual(mergeBar(["", ""], "1"), []);
});
