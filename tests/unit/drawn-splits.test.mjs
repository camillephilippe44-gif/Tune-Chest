/** Découper une mesure au stylet : le trait devient la forme la plus proche. */
import assert from "node:assert/strict";
import test from "node:test";
import { SPLITS, splitBar } from "../../src/js/shared/music/bar-places.js";
import {
  addStroke,
  readShape,
  readStroke,
  recutBar,
} from "../../src/js/shared/music/drawn-splits.js";

const RISING = [
  [-0.85, -0.7],
  [0.1, 0.05],
  [0.8, 0.9],
];
const FALLING = [
  [-0.9, 0.8],
  [0.85, -0.75],
];
const HALF_DOWN = [
  [0.05, 0],
  [0.8, -0.85],
];
const HALF_UP_LEFT = [
  [-0.8, 0.85],
  [-0.05, 0.05],
];
const ANGLE = [
  [0.85, 0.8],
  [0.05, 0],
  [0.8, -0.85],
];
const TOP_LINE = [
  [0, 0.9],
  [0.05, 0.05],
];
const vertical = (x) => [
  [x, 0.9],
  [x + 0.05, -0.9],
];

const QUARTERS = "1/4,1/4,1/4,1/4";

/** Trace plusieurs traits à la suite, comme dans l'éditeur. */
function draw(strokes, { bar = [], ...options } = {}) {
  let drawn;
  let shape = readShape(bar, options.isTriple);
  let current = bar;
  for (const stroke of strokes) {
    const added = addStroke(current, stroke, { ...options, drawn });
    drawn = added.rays;
    if (!added.shape) continue;
    ({ shape } = added);
    current = recutBar(current, shape, options.isTriple);
  }
  return { shape, bar: current };
}

test("chaque découpage se relit dans la mesure", () => {
  for (const { shape, beats } of SPLITS) assert.equal(readShape(splitBar([], beats).bar), shape);
  assert.equal(readShape(["D", "G"], true), "2/3,1/3");
});

test("une diagonale coupe en deux, dans un sens comme dans l'autre", () => {
  assert.equal(draw([RISING]).shape, "1/2,1/2");
  assert.equal(draw([[...RISING].reverse()]).shape, "1/2,1/2");
  assert.equal(draw([FALLING]).shape, "1/2,1/2");
});

test("une croix coupe en quatre, quel que soit l'ordre des traits", () => {
  assert.equal(draw([RISING, FALLING]).shape, "1/4,1/4,1/4,1/4");
  assert.equal(draw([FALLING, RISING]).shape, "1/4,1/4,1/4,1/4");
});

test("les formes intermédiaires", () => {
  assert.equal(draw([RISING, HALF_DOWN]).shape, "1/2,1/4,1/4");
  assert.equal(draw([RISING, HALF_UP_LEFT]).shape, "1/4,1/4,1/2");
  assert.equal(draw([ANGLE.map(([x, y]) => [y, -x])]).shape, "3/4,1/4");
  assert.equal(draw([ANGLE.map(([x, y]) => [-x, y])]).shape, "1/4,3/4");
  assert.equal(draw([TOP_LINE, HALF_DOWN]).shape, "2/3,1/3");
});

test("l'autre sens de lecture a ses propres formes", () => {
  const options = { isCounterclockwise: true };
  const topAngle = ANGLE.map(([x, y]) => [y, x]);
  assert.equal(draw([ANGLE], options).shape, "3/4,1/4");
  assert.equal(draw([topAngle], options).shape, "1/4,3/4");
  assert.equal(draw([RISING, HALF_UP_LEFT], options).shape, "1/4,1/4,1/2");
  assert.equal(draw([topAngle, HALF_DOWN], options).shape, "1/4,1/2,1/4");
});

test("le trait entre le dernier temps et le premier s'ajoute tout seul", () => {
  assert.equal(draw([ANGLE]).shape, "1/2,1/4,1/4");
  const leftAngle = ANGLE.map(([x, y]) => [-x, y]);
  assert.equal(draw([leftAngle], { isCounterclockwise: true }).shape, "1/4,1/4,1/2");
});

test("mesure à trois temps : une diagonale, puis une croix", () => {
  assert.equal(draw([RISING], { isTriple: true }).shape, "2/3,1/3");
  assert.equal(draw([RISING, FALLING], { isTriple: true }).shape, "1/3,1/3,1/3");
});

test("un trait vertical coupe là où il est", () => {
  assert.equal(draw([vertical(0)]).shape, "1/2,1/2");
  assert.equal(draw([vertical(0.45)]).shape, "3/4,1/4");
  assert.equal(draw([vertical(0), vertical(0.5)]).shape, "1/2,1/4,1/4");
});

test("affichage classique : le trait coupe à la place libre la plus proche", () => {
  const upright = { isSlanted: false };
  const leaning = [
    [0.15, 0.9],
    [-0.2, -0.8],
  ];
  const short = [
    [0.02, 0.6],
    [0, -0.3],
  ];
  assert.equal(draw([leaning], upright).shape, "1/2,1/2");
  assert.equal(draw([short], upright).shape, "1/2,1/2");
  assert.equal(draw([vertical(-0.6)], upright).shape, "1/4,3/4");
  assert.equal(draw([vertical(0), vertical(0.22)], upright).shape, "1/2,1/4,1/4");
  assert.equal(draw([vertical(0), vertical(-0.35)], upright).shape, "1/4,1/4,1/2");
  assert.equal(draw([vertical(0), vertical(0)], upright).shape, "1/2,1/2");
  assert.equal(draw([vertical(0), vertical(0.5), vertical(-0.5)], upright).shape, QUARTERS);
  assert.equal(draw([FALLING], upright).shape, "1/2,1/2", "très penché, il coupe en son milieu");
  assert.deepEqual(draw([vertical(0.4)], { ...upright, bar: ["D", "G"] }).bar, ["D", "%", "G", ""]);
});

test("affichage classique, à trois temps : au milieu, deux temps puis un", () => {
  const options = { isSlanted: false, isTriple: true };
  assert.equal(draw([vertical(0)], options).shape, "2/3,1/3");
  assert.equal(draw([vertical(-0.35)], options).shape, "1/3,2/3");
  assert.equal(draw([vertical(0), vertical(-0.3)], options).shape, "1/3,1/3,1/3");
});

test("les accords gardent leur place dans le temps", () => {
  assert.deepEqual(draw([RISING], { bar: ["D"] }).bar, ["D", ""]);
  assert.deepEqual(draw([HALF_DOWN], { bar: ["D", "G"] }).bar, ["D", "%", "G", ""]);
  assert.deepEqual(draw([FALLING], { bar: ["D", "G"] }).bar, ["D", "", "G", ""]);
});

test("un petit trait, ou un trait qui sort de la case, ne découpe rien", () => {
  const horizontal = [
    [-0.9, 0],
    [0.9, 0.05],
  ];
  const far = [
    [-0.9, -0.9],
    [3, 3],
  ];
  const short = [
    [0, 0],
    [0.2, 0.2],
  ];
  for (const stroke of [horizontal, far, short]) assert.equal(readStroke(stroke), null);
});

test("affichage classique : un trait qui déborde ou penche coupe quand même", () => {
  const upright = { isSlanted: false };
  const overflowing = [
    [0.1, 2.4],
    [-0.1, -2.2],
  ];
  const veryLeaning = [
    [0.45, 0.8],
    [-0.45, -0.8],
  ];
  const nearEdge = [
    [0.75, 0.9],
    [1.05, -0.9],
  ];
  assert.equal(draw([overflowing], upright).shape, "1/2,1/2");
  assert.equal(draw([veryLeaning], upright).shape, "1/2,1/2");
  assert.equal(draw([nearEdge], upright).shape, "3/4,1/4");
  const slip = [
    [0, 0.1],
    [0.05, -0.2],
  ];
  assert.equal(addStroke([], slip, upright), null, "un toucher glissé ne coupe rien");
});

test("en diagonales, un trait long mais mal centré suit son sens", () => {
  const offCenter = [
    [-0.9, -0.1],
    [0.1, 0.9],
  ];
  assert.equal(draw([offCenter]).shape, "1/2,1/2");
});
