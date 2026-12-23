/** Échanges : morceaux reçus (src/js/features/exchange/). */
import assert from "node:assert/strict";
import test from "node:test";
import { countContent, isCatalogue } from "../../src/js/features/exchange/received.js";

test("un contenu reçu est reconnu et compté", () => {
  assert.equal(isCatalogue({ app: "tune-chest", tunes: [] }), true);
  assert.equal(isCatalogue({ app: "autre", tunes: [] }), false);
  assert.equal(isCatalogue(null), false);
  assert.equal(countContent({ tunes: [1] }), "1 morceau");
  assert.equal(countContent({ tunes: [1, 2], sets: [1] }), "2 morceaux et 1 suite");
});
