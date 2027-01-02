/** Parties d'un tour, d'après la partition ou le nombre de mesures. Partitions inventées. */
import assert from "node:assert/strict";
import test from "node:test";
import { listUnits } from "../../src/js/features/ceilidh/model/units.js";

const names = (tune) => listUnits(tune).map(({ name, bars }) => `${name}${bars}`);
const bars = (count) => "G2B2 d2B2|".repeat(count);
const abc = (...parts) => `X:1\nM:4/4\nL:1/8\nK:G\n${parts.join("\n")}`;

test("sans partition : parties de 16 mesures, de 8 pour un morceau court", () => {
  assert.deepEqual(names({ bars: 32 }), ["A8", "A′8", "B8", "B′8"]);
  assert.deepEqual(names({ bars: 16 }), ["A8", "B8"]);
  assert.deepEqual(names({ bars: 48, parts: 3 }).length, 6);
  assert.deepEqual(names({ bars: 24, parts: 2 }), ["A12", "B12"]);
  assert.deepEqual(names({ bars: 0, parts: 2 }), []);
  assert.deepEqual(names({ bars: 35, parts: 2 }), []);
});

test("d'après la partition : des parties de longueurs différentes", () => {
  const tune = abc(`|:${bars(8)}:|`, `${bars(8)}|]`);
  assert.deepEqual(names({ bars: 24, parts: 2, abc: tune }), ["A8", "A′8", "B8"]);
  assert.deepEqual(names({ bars: 32, parts: 2, abc: tune }), ["A8", "A′8", "B8", "B′8"]);
});
