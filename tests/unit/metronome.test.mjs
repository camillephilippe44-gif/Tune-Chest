/** Métronome : tempo et accents (src/js/features/tools/tempo.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  addTap,
  clampTempo,
  faster,
  getAccents,
  getTappedTempo,
  MUTED,
  nextAccent,
  NORMAL,
  slower,
  STRONG,
} from "../../src/js/features/tools/tempo.js";

test("le tempo reste entre 30 et 300, et avance plus vite au-dessus de 160", () => {
  assert.equal(clampTempo(10), 30);
  assert.equal(clampTempo(999), 300);
  assert.equal(faster(158), 160);
  assert.equal(faster(160), 164);
  assert.equal(slower(160), 158);
  assert.equal(slower(162), 158);
});

test("les accents enregistrés ne servent que s'ils vont avec la mesure", () => {
  assert.deepEqual(getAccents("3/4"), [STRONG, NORMAL, NORMAL]);
  assert.deepEqual(getAccents("3/4", [MUTED, STRONG, NORMAL]), [MUTED, STRONG, NORMAL]);
  assert.deepEqual(getAccents("6/8", [MUTED, STRONG, NORMAL]), [STRONG, NORMAL]);
  assert.deepEqual([STRONG, NORMAL, MUTED].map(nextAccent), [NORMAL, MUTED, STRONG]);
});

const tapAt = (moments) => moments.reduce(addTap, []);

test("quatre appuis réguliers donnent le tempo", () => {
  assert.equal(getTappedTempo(tapAt([0, 500, 1000])), null);
  assert.equal(getTappedTempo(tapAt([0, 500, 1000, 1500])), 120);
});

test("une pause ou un appui irrégulier recommence le compte", () => {
  assert.deepEqual(tapAt([0, 500, 4000]), [4000]);
  assert.deepEqual(tapAt([0, 500, 1000, 1100]), [1100]);
});
