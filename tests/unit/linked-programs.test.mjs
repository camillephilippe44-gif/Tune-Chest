/** Programmes de céilí donnés avec un groupe : une seule invitation à accepter. */
import assert from "node:assert/strict";
import test from "node:test";
import { isUpcoming } from "../../src/js/features/ceilidh/model/past-programs.js";

test("seul un programme daté, aujourd'hui ou plus tard, est à venir", () => {
  const today = "2027-01-02";
  const check = (program) => isUpcoming(program, today);
  assert.equal(check({ name: "Bal, 10 janvier 2027" }), true);
  assert.equal(check({ name: "Bal", day: "2027-01-02" }), true);
  assert.equal(check({ name: "Bal, 1er janvier 2027" }), false);
  assert.equal(check({ name: "Bal sans date" }), false);
});
