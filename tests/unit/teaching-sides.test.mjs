/** Teach : « J'enseigne » et « J'apprends » (src/js/shared/teaching-sides.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { findSide, LEARN, listSides, TEACH } from "../../src/js/shared/teaching-sides.js";

test("un élève invité ne voit que son côté", () => {
  assert.deepEqual(listSides({ hasAttended: true }), [LEARN]);
  assert.deepEqual(listSides({}), [LEARN]);
});

test("un professeur ne voit que le sien, sauf s'il prend aussi des cours", () => {
  assert.deepEqual(listSides({ canTeach: true }), [TEACH]);
  assert.deepEqual(listSides({ hasTaught: true, hasAttended: true }), [TEACH, LEARN]);
  assert.deepEqual(listSides({ canTeach: true, isTester: true }), [TEACH, LEARN]);
});

test("on arrive là où l'on a des cours, puis là où l'on était", () => {
  const both = [TEACH, LEARN];
  assert.equal(findSide(both, null, { hasAttended: true }), LEARN);
  assert.equal(findSide(both, null, { hasTaught: true, hasAttended: true }), TEACH);
  assert.equal(findSide(both, LEARN, { hasTaught: true }), LEARN);
  assert.equal(findSide([LEARN], TEACH, {}), LEARN);
});
