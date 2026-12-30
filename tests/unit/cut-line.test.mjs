/** Couper une mesure d'un trait pendant qu'on écrit les accords (src/js/shared/ink/cut-line.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { cutBarAt, hasLineSign, isLongLine } from "../../src/js/shared/ink/cut-line.js";

const HEIGHT = 100;

test("un long trait droit coupe, pas une lettre", () => {
  const line = [
    [50, 5],
    [51, 50],
    [53, 95],
  ];
  const stem = [
    [50, 25],
    [50, 75],
  ];
  const letter = [
    [50, 5],
    [90, 30],
    [50, 50],
    [90, 70],
    [50, 95],
  ];
  assert.equal(isLongLine(line, HEIGHT), true);
  assert.equal(isLongLine(stem, HEIGHT), false);
  assert.equal(isLongLine(letter, HEIGHT), false);
  const large = [
    [80, 30],
    [82, 150],
  ];
  assert.equal(isLongLine(large, 175), true, "dans une grande case, pas besoin d'aller au bord");
});

test("un trait lu comme un signe, seul ou à côté d'un accord", () => {
  for (const sign of ["|", "l", "I", "1", "/"]) assert.equal(hasLineSign(sign, ""), true);
  assert.equal(hasLineSign("Em |", "Em"), true);
  assert.equal(hasLineSign("| Em", "Em"), true);
  assert.equal(hasLineSign("G/", "G"), false, "la basse reste à écrire");
  assert.equal(hasLineSign("Em7", "Em"), false);
  assert.equal(hasLineSign("Em", "Em"), false);
});

test("la mesure est coupée où le trait passe", () => {
  assert.deepEqual(cutBarAt(["D"], 0.5, { isSlanted: false }), ["D", ""]);
  assert.deepEqual(cutBarAt([], 0.75, { isSlanted: false }), ["", "%", "%", ""]);
  assert.deepEqual(cutBarAt(["D"], 0.2, { isSlanted: true }), ["D", ""]);
});
