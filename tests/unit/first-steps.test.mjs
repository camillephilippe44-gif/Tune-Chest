/** Guide d'un nouveau groupe (src/js/features/band/first-steps/steps.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { listSteps } from "../../src/js/features/band/first-steps/steps.js";

test("le guide coche ce qui est fait, puis disparaît", () => {
  const band = { gd: 1, zs: [], rt: [{}], songs: [], ev: [], polls: [], sls: [] };
  assert.deepEqual(
    listSteps(band, 1).map(({ isDone }) => isDone),
    [false, true, false, false],
  );
  assert.deepEqual(listSteps({ ...band, ev: [{}], sls: [{}] }, 2), []);
});

test("un groupe d'avant n'a pas de guide", () => {
  assert.deepEqual(listSteps({ zs: [] }, 1), []);
});
