/** Boutons ♯ et ♭ : mettre, enlever, remplacer. */
import assert from "node:assert/strict";
import test from "node:test";
import { getAccidental, toggleAccidental } from "../../src/js/shared/music/accidentals.js";
import { transposeChord } from "../../src/js/shared/music/chord-names.js";

test("l'altération se met, s'enlève et se remplace ; type, basse et décalage restent", () => {
  assert.equal(toggleAccidental("F", "#"), "F#");
  assert.equal(toggleAccidental("F#m7/C#<", "#"), "Fm7/C#<");
  assert.equal(toggleAccidental("A#7", "b"), "Ab7");
  assert.equal(toggleAccidental("%", "#"), "%");
  assert.equal(toggleAccidental("NC", "b"), "NC");
  assert.equal(getAccidental("Bbm"), "b");
  assert.equal(getAccidental("B"), "");
});

test("les écritures rares se transposent aussi", () => {
  assert.equal(transposeChord("E#", 2), "G");
  assert.equal(transposeChord("Cb", 1), "C");
});
