/** Index alphabétique et présence en ligne. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isOnline,
  replaceOnline,
  updateOnline,
} from "../../src/js/features/presence/online-list.js";
import { findNearestLetter } from "../../src/js/shared/letter-bar/letters.js";

const LETTERS = [..."ABCDEF"];

test("lettre la plus proche ; à égale distance, la suivante ; rien si la liste est vide", () => {
  assert.equal(findNearestLetter(LETTERS, 2, new Set("AC")), "C");
  assert.equal(findNearestLetter(LETTERS, 2, new Set("BD")), "D");
  assert.equal(findNearestLetter(LETTERS, 5, new Set("A")), "A");
  assert.equal(findNearestLetter(LETTERS, 0, new Set()), null);
});

test("présence : arrivées, départs, et changement d'appareil", () => {
  replaceOnline({ alice: { metas: [{}] }, bob: { metas: [] } });
  assert.deepEqual([isOnline("alice"), isOnline("bob")], [true, false]);
  updateOnline({ joins: { bob: {} }, leaves: { alice: {} } });
  assert.deepEqual([isOnline("alice"), isOnline("bob")], [false, true]);
  updateOnline({ joins: { bob: {} }, leaves: { bob: {} } });
  assert.equal(isOnline("bob"), true);
});
