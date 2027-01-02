/** Numéros des mesures, et groupes de huit de l'aperçu de l'éditeur. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { numberBars } from "../../src/js/shared/music/bar-numbers.js";
import {
  findGroup,
  keepInside,
  listGroups,
} from "../../src/js/features/scores/editor/overview/groups.js";

test("la levée ne compte pas", () => {
  assert.deepEqual(numberBars([0.25, 1, 1], 1), [0, 1, 2]);
  assert.deepEqual(numberBars([1, 1, 1], 1), [1, 2, 3]);
});

test("une mesure coupée par une reprise n'a qu'un numéro", () => {
  assert.deepEqual(
    numberBars([0.25, 1, 0.75, 0.25, 1], 1, () => true),
    [0, 1, 2, 2, 3],
  );
  assert.deepEqual(
    numberBars([1, 0.5, 0.5, 0.5, 0.5, 1], 1, () => true),
    [1, 2, 2, 3, 3, 4],
  );
  assert.deepEqual(
    numberBars([1, 0.5, 0.5, 1], 1, () => false),
    [1, 2, 3, 4],
  );
});

test("sans chiffrage connu, chaque mesure compte", () => {
  assert.deepEqual(numberBars([0.5, 1], 0), [1, 2]);
  assert.deepEqual(numberBars([0.5], 1), [1]);
});

test("les mesures vont par huit ; la dernière série peut être courte", () => {
  const starts = Array.from({ length: 18 }, (_, index) => ({ number: index + 1, x: index * 100 }));
  const groups = listGroups(starts, 1800);
  assert.deepEqual(groups, [
    { start: 0, end: 800 },
    { start: 800, end: 1600 },
    { start: 1600, end: 1800 },
  ]);
  const find = (left) => findGroup(groups, { left, visible: 400, width: 1800 });
  assert.deepEqual([0, 500, 700, 1400].map(find), [0, 0, 1, 2]);
  assert.equal(keepInside(groups[0], 700, 400), 400);
  assert.equal(keepInside(groups[2], 1700, 400), 1600);
});
