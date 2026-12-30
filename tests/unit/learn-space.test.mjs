/** Petites phrases de l'écran Apprendre (src/js/features/learn-space/describe.js). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCount, describeToday } from "../../src/js/features/learn-space/describe.js";

test("nombre et pluriel", () => {
  assert.equal(describeCount(0, "morceau"), "");
  assert.equal(describeCount(1, "chanson"), "1 chanson");
  assert.equal(describeCount(3, "morceau"), "3 morceaux");
});

test("séance du jour : à faire, terminée, ou jamais commencée", () => {
  assert.equal(describeToday({ dueCount: 2, doneCount: 1 }), "2 morceaux à réviser");
  assert.equal(describeToday({ dueCount: 0, doneCount: 4 }), "✔ terminée");
  assert.match(describeToday({ dueCount: 0, doneCount: 0 }), /rejouer/);
});
