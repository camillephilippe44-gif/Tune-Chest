/** « Réviser » : ce que je montre, ce que je sais (js/services/my-practice.js). */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import {
  chooseRecording,
  copyShownParts,
  getChosenRecording,
  getMark,
  getTitleKey,
  GRID,
  isPartShown,
  KNOWN,
  SCORES,
  showPart,
  TO_REVIEW,
  toggleMark,
} from "../../src/js/services/my-practice.js";

beforeEach(() => {
  delete getCatalogue().mySets;
});

test("un titre garde la même clé d’une setlist à l’autre", () => {
  assert.equal(getTitleKey({ k: "z", z: "gz1", uid: "a" }), "gz1");
  assert.equal(getTitleKey({ k: "c", sid: "s1", uid: "b" }), "song/s1");
  assert.equal(getTitleKey({ k: "m", tid: 4, uid: "c" }), "item/c");
});

test("tout est montré au départ, puis chaque partie se masque et revient", () => {
  assert.ok(isPartShown("gz1", SCORES));
  showPart("gz1", SCORES, false);
  showPart("gz1", SCORES, false);
  showPart("gz1", GRID, false);
  assert.deepEqual(getCatalogue().mySets, { gz1: { rv: "sg" } });
  showPart("gz1", SCORES, true);
  assert.ok(isPartShown("gz1", SCORES));
  assert.ok(!isPartShown("gz1", GRID));
  showPart("gz1", GRID, true);
  assert.deepEqual(getCatalogue().mySets, {});
});

test("le même affichage se copie, sans toucher aux autres réglages", () => {
  toggleMark("gz2", KNOWN);
  showPart("gz1", GRID, false);
  copyShownParts("gz1", ["gz1", "gz2"]);
  assert.ok(!isPartShown("gz2", GRID));
  assert.equal(getMark("gz2"), KNOWN);
});

test("une marque remplace l’autre, et s’enlève en la touchant encore", () => {
  toggleMark("gz1", TO_REVIEW);
  toggleMark("gz1", KNOWN);
  assert.equal(getMark("gz1"), KNOWN);
  toggleMark("gz1", KNOWN);
  assert.equal(getMark("gz1"), "");
});

test("l’enregistrement choisi est retenu", () => {
  chooseRecording("gz1", "https://exemple.test/a.mp3");
  assert.equal(getChosenRecording("gz1"), "https://exemple.test/a.mp3");
});
