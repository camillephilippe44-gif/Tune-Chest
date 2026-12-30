/** Image de la caméra pendant qu'on filme (src/js/features/videos/picture.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { isBlank, isLyingDown } from "../../src/js/features/videos/picture.js";

test("une image noire ou vide se distingue d'une pièce sombre", () => {
  assert.ok(isBlank(new Uint8ClampedArray([0, 0, 0, 255, 2, 1, 0, 255])));
  assert.ok(isBlank(new Uint8ClampedArray([0, 0, 0, 0])));
  assert.ok(!isBlank(new Uint8ClampedArray([0, 0, 0, 255, 9, 4, 3, 255])));
});

test("l'image du capteur est redressée seulement si le film est dans l'autre sens", () => {
  const lying = { width: 1280, height: 720 };
  const standing = { width: 720, height: 1280 };
  assert.ok(isLyingDown(lying, standing));
  assert.ok(isLyingDown(standing, lying));
  assert.ok(!isLyingDown(standing, standing));
  assert.ok(!isLyingDown(lying, {}));
});
