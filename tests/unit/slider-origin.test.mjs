/** Deux appuis sur une barre la remettent à l'origine (shared/slider-origin.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { createDoubleTapReader } from "../../src/js/shared/slider-origin.js";

const tap = (start, changes = {}) => ({
  bar: "a",
  x: 50,
  y: 10,
  start,
  end: start + 80,
  ...changes,
});

test("deux appuis rapides au même endroit, puis il en faut deux autres", () => {
  const isDouble = createDoubleTapReader();
  assert.equal(isDouble(tap(0)), false);
  assert.equal(isDouble(tap(200)), true);
  assert.equal(isDouble(tap(400)), false);
  assert.equal(isDouble(tap(600)), true);
});

test("trop lents, trop loin, ou sur deux barres : deux réglages", () => {
  for (const second of [tap(900), tap(200, { x: 90 }), tap(200, { bar: "b" })]) {
    const isDouble = createDoubleTapReader();
    isDouble(tap(0));
    assert.equal(isDouble(second), false);
  }
});

test("un glissement ou un appui long ne compte pas", () => {
  const isDouble = createDoubleTapReader();
  isDouble(tap(0));
  assert.equal(isDouble(tap(200, { end: Infinity })), false);
  assert.equal(isDouble(tap(300)), false);
});
