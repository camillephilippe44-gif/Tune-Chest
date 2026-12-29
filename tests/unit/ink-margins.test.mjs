/** Les traits au stylet qui dépassent gardent leur place autour de la feuille. */
import assert from "node:assert/strict";
import test from "node:test";
import { getEndMargins, getSideMargins } from "../../src/js/features/free-sheet/ink-margins.js";

const createBars = (...points) => ({
  k: "s",
  m: [[], [], [], []],
  ink: points.length ? [{ p: points, h: 100, w: 4 }] : [],
});

test("sans trait qui dépasse, la feuille garde toute sa largeur", () => {
  assert.deepEqual(getSideMargins([createBars(), createBars([10, 5], [990, 90])]), {
    left: 0,
    right: 0,
  });
  assert.deepEqual(getEndMargins([]), { top: 0, bottom: 0 });
});

test("un trait à droite ou à gauche tient dans la page, une fois la feuille rétrécie", () => {
  const { left, right } = getSideMargins([createBars([-50, 10], [20, 10]), createBars([1064, 50])]);
  const width = (100 - left - right) / 100;
  assert.ok(left / 100 - 0.052 * width >= 0);
  assert.ok(left / 100 + 1.066 * width <= 1);
});

test("au-dessus du premier élément et sous le dernier, la place est gardée aussi", () => {
  const { top, bottom } = getEndMargins([createBars([10, -50]), createBars([10, 150])]);
  assert.equal(top, 1.55);
  assert.equal(bottom, 1.55);
  assert.deepEqual(getEndMargins([createBars([10, 20])]), { top: 0, bottom: 0 });
});
