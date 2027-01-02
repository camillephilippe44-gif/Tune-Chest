/** Anciens céilís repliés dans la liste. Programmes inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { getProgramDay, splitPrograms } from "../../src/js/features/ceilidh/model/past-programs.js";

const TODAY = "2027-01-02";
const split = (...programs) => {
  const { current, past } = splitPrograms(programs, TODAY);
  return [current, past].map((list) => list.map(({ name }) => name));
};

test("la date vient du champ, sinon du nom", () => {
  assert.equal(getProgramDay({ name: "Bal, 10 janvier 2027" }), "2027-01-10");
  assert.equal(getProgramDay({ name: "1er août 2026" }), "2026-08-01");
  assert.equal(getProgramDay({ name: "Bal du 3 mars 2025", day: "2027-05-04" }), "2027-05-04");
  assert.equal(getProgramDay({ name: "Bal 2026" }), "");
});

test("le plus récent et ceux à venir restent visibles", () => {
  const sent = { sh: { id: "x" }, sent: "2026-12-30" };
  assert.deepEqual(split({ name: "Essai" }, { name: "B, 10 janvier 2027" }, { name: "Vieux" }), [
    ["Essai", "B, 10 janvier 2027"],
    ["Vieux"],
  ]);
  assert.deepEqual(
    split({ name: "A" }, { name: "Reçu", ...sent }, { name: "Fini", ...sent, ok: 1 }),
    [["A", "Reçu"], ["Fini"]],
  );
  assert.deepEqual(split({ name: "Seul, 3 mars 2020" }), [["Seul, 3 mars 2020"], []]);
  assert.deepEqual(split(), [[], []]);
});
