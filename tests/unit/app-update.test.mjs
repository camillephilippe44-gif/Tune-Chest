/** Numéro affiché d'une version (src/js/features/app-update/version-label.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { getVersionLabel } from "../../src/js/features/app-update/version-label.js";

const LABELS = { "tc-v620": "6.8.1" };

test("une version connue a son numéro", () => {
  assert.equal(getVersionLabel("tc-v620", LABELS), "6.8.1");
});

test("les anciennes versions se comptent par centièmes", () => {
  assert.equal(getVersionLabel("tc-v93", LABELS), "1.0");
  assert.equal(getVersionLabel("tc-v98", LABELS), "1.05");
  assert.equal(getVersionLabel("tc-v293", LABELS), "3.0");
  assert.equal(getVersionLabel("", LABELS), "1.0");
});

test("après la 5, une version inconnue reste la 5", () => {
  assert.equal(getVersionLabel("tc-v599", LABELS), "5");
});
