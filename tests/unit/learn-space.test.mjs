/** Petite phrase de l'écran Apprendre (src/js/features/learn-space/describe.js). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { describeToday } from "../../src/js/features/learn-space/describe.js";

test("séance du jour : à faire, terminée, ou jamais commencée", () => {
  assert.equal(describeToday({ dueCount: 2, doneCount: 1 }), "2 morceaux à réviser");
  assert.equal(describeToday({ dueCount: 1, doneCount: 0 }), "1 morceau à réviser");
  assert.equal(describeToday({ dueCount: 0, doneCount: 4 }), "✔ terminée");
  assert.match(describeToday({ dueCount: 0, doneCount: 0 }), /rejouer/);
});
