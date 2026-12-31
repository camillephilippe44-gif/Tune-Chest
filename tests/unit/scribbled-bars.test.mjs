/** Griffonner plusieurs mesures d'un coup, et angles qui découpent. */
import assert from "node:assert/strict";
import test from "node:test";
import { addStroke, isCorner } from "../../src/js/shared/music/drawn-splits.js";
import { isCovered, spreadPoints } from "../../src/js/shared/ink/scribbled-bars.js";

const cell = (left, top) => ({ left, top, width: 100, height: 60 });
/** Zigzag serré qui avance de gauche à droite. */
const zigzag = (from, to, top, bottom) =>
  spreadPoints(
    Array.from({ length: 21 }, (_, index) => [
      from + ((to - from) * index) / 20,
      index % 2 ? top : bottom,
    ]),
  );

test("les mesures rayées comptent, pas celles qu'on effleure", () => {
  const points = zigzag(110, 290, 10, 72);
  assert.equal(isCovered(cell(100, 0), points), true);
  assert.equal(isCovered(cell(200, 0), points), true);
  assert.equal(isCovered(cell(0, 0), points), false);
  assert.equal(isCovered(cell(100, 60), points), false);
});

test("un griffonnage plat, au milieu des cases, compte aussi", () => {
  assert.equal(isCovered(cell(0, 0), zigzag(0, 100, 25, 36)), true);
});

const CENTER = [0.05, -0.08];
const shapeOf = (from, to, isCounterclockwise) =>
  addStroke([], [from, CENTER, to], { isCounterclockwise })?.shape;

test("un angle d'un seul geste, dans les deux sens de lecture", () => {
  const [topLeft, topRight, bottomLeft, bottomRight] = [
    [-0.9, 0.92],
    [0.94, 0.9],
    [-0.92, -0.9],
    [0.9, -0.94],
  ];
  assert.equal(shapeOf(topLeft, topRight, true), "1/4,3/4");
  assert.equal(shapeOf(topRight, bottomRight, true), "3/4,1/4");
  assert.equal(shapeOf(bottomLeft, bottomRight, false), "3/4,1/4");
  assert.equal(shapeOf(bottomLeft, topLeft, false), "1/4,3/4");
  for (const [from, to] of [
    [topLeft, topRight],
    [topRight, bottomRight],
    [bottomLeft, bottomRight],
    [bottomLeft, topLeft],
  ]) {
    assert.equal(isCorner([from, CENTER, to]), true);
  }
});

test("un grand « C », un « A » ou un « 7 » ne sont pas des angles", () => {
  const big = [
    [0.7, 0.8],
    [0, 0.95],
    [-0.8, 0.5],
    [-0.9, 0],
    [-0.7, -0.6],
    [0, -0.95],
    [0.7, -0.8],
  ];
  assert.equal(isCorner(big), false);
  assert.equal(
    isCorner([
      [-0.8, -0.9],
      [0, 0.9],
      [0.8, -0.9],
    ]),
    false,
  );
  assert.equal(
    isCorner([
      [-0.8, 0.9],
      [0.8, 0.9],
      [-0.2, -0.9],
    ]),
    false,
  );
});
