/** Notes écrites une par une au stylet : place, pleine ou vide, puis correction. */
import assert from "node:assert/strict";
import test from "node:test";
import { correctHeads } from "../../src/js/features/scores/editor/handwriting/correct-heads.js";
import { readHead } from "../../src/js/features/scores/editor/handwriting/read-head.js";

const TRIES = 60;
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (low, high) => low + random() * (high - low);
const shake = ([x, y]) => [x + between(-0.05, 0.05), y + between(-0.05, 0.05)];

/** Tour d'ellipse, de `turns` tours, qui peut rétrécir. */
function loop(x, y, { turns = 1, shrink = 0, size = between(0.8, 1.7), start = 0 } = {}) {
  const count = Math.round(40 * turns);
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = start + (index / 40) * 2 * Math.PI;
    const reach = size * (1 - (shrink * index) / count);
    return shake([x + Math.cos(angle) * 0.6 * reach, y + Math.sin(angle) * 0.42 * reach]);
  });
}
function line(...points) {
  return points.slice(1).flatMap(([x, y], index) => {
    const [fromX, fromY] = points[index];
    const at = (step) => [fromX + ((x - fromX) * step) / 12, fromY + ((y - fromY) * step) / 12];
    return Array.from({ length: 13 }, (_, step) => shake(at(step)));
  });
}
const zigzag = (x, y) =>
  line(
    [x - 0.6, y + 0.3],
    [x - 0.2, y - 0.4],
    [x, y + 0.4],
    [x + 0.3, y - 0.4],
    [x + 0.6, y + 0.2],
  );

const WRITINGS = {
  "rond vide": [false, (x, y) => [loop(x, y, { start: between(0, 6) })]],
  "rond vide mal fermé": [false, (x, y) => [loop(x, y, { turns: 0.85, start: between(0, 6) })]],
  "rond vide qui se recouvre": [false, (x, y) => [loop(x, y, { turns: between(1.1, 1.6) })]],
  "rond vide en deux traits": [
    false,
    (x, y) => [
      loop(x, y, { turns: 0.5, size: 1.2 }),
      loop(x, y, { turns: 0.5, size: 1.2, start: Math.PI }),
    ],
  ],
  "spirale noircie": [true, (x, y) => [loop(x, y, { turns: 3, shrink: 1 })]],
  "noirci en tournant": [true, (x, y) => [loop(x, y, { turns: 3, shrink: 0.5 })]],
  zigzag: [true, (x, y) => [zigzag(x, y)]],
  "contour puis zigzag": [true, (x, y) => [loop(x, y, { size: 1.1 }), zigzag(x, y)]],
  "point posé": [true, (x, y) => [[[x, y]]]],
  "petit trait penché": [true, (x, y) => [line([x - 0.5, y + 0.25], [x + 0.5, y - 0.25])]],
};

for (const [name, [isFilled, write]] of Object.entries(WRITINGS)) {
  test(`${name} : ${isFilled ? "pleine" : "vide"}, à la bonne hauteur`, () => {
    for (let count = 0; count < TRIES; count++) {
      const y = Math.round(between(0, 16)) / 2 - 2;
      const head = readHead(write(5, y + between(-0.08, 0.08)));
      assert.equal(head?.isFilled, isFilled, `essai ${count}`);
      assert.ok(Math.abs(head.y - y) < 0.25, `essai ${count}`);
    }
  });
}

test("une queue tracée avec la note ne compte pas ; seule, ce n'est pas une note", () => {
  const stem = line([5.6, 3], [5.65, -0.3]);
  assert.equal(readHead([stem]), null);
  assert.equal(readHead([line([1, 1], [6, 1.2])]), null);
  const head = readHead([loop(5, 3, { turns: 3, shrink: 1, size: 1 }), stem]);
  assert.equal(Math.round(head.y * 2) / 2, 3);
});

const abc = "K:G\nGA B4|";
const note = (textStart, textEnd, length) => ({
  ...{ start: textStart, end: textEnd, textStart, textEnd, length },
});
const score = { abc, notes: [note(4, 5, 1 / 8), note(5, 6, 1 / 8), note(7, 9, 1 / 2)] };
const sights = [1, 4, 7].map((x, index) => ({ index, x, heads: [2] }));
const head = (x, isFilled) => ({
  ...{ x, pitches: [8], isFilled },
  length: [1, isFilled ? 4 : 2],
});
const correct = (written) => correctHeads(score, [written], sights).changes.map(({ text }) => text);

test("écrire par-dessus : la hauteur change, la durée seulement si le genre de note change", () => {
  assert.deepEqual(correct(head(1.2, true)), ["d"]);
  assert.deepEqual(correct(head(1.2, false)), ["d4"]);
  assert.deepEqual(correct(head(7, false)), ["d4"]);
  assert.deepEqual(correct(head(7, true)), ["d2"]);
  assert.equal(correctHeads(score, [head(2.5, true)], sights).items.length, 1);
});
