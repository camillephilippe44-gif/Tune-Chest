/** Durées des morceaux déjà importés (src/js/features/databases/length-check/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  applyLength,
  compareLength,
  findOnlyRecord,
} from "../../src/js/features/databases/length-check/plan.js";

const write = (bars, note = "G") => {
  const part = Array(bars).fill(`${note}ABc dedB`).join("|");
  return `X:1\nT:Essai\nR:reel\nM:4/4\nL:1/8\nK:G\n|:${part}:|\n|:${part}:|`;
};
const scores = [write(4), write(8), write(8, "B")];
const usual = { bars: 32, parts: 2, count: 2, total: 3 };
const short = { abc: write(4), bars: 16, parts: 2, rhythm: "single reel" };

test("une version plus courte prend la durée la plus fréquente", () => {
  const result = compareLength(short, scores, usual);
  assert.deepEqual(result, { bars: 32, parts: 2, isSure: true });
  const tune = { ...short };
  applyLength(tune, result);
  assert.deepEqual([tune.bars, tune.rhythm, tune.abc], [32, "reel", short.abc]);
});

test("rien ne change si la durée est bonne, réglée à la main, ou sans vraie majorité", () => {
  assert.equal(compareLength({ abc: write(8), bars: 32, parts: 2 }, scores, usual), null);
  assert.equal(compareLength({ ...short, bars: 24 }, scores, usual), null);
  assert.equal(compareLength(short, scores, { ...usual, count: 1, total: 2 }), null);
  assert.equal(compareLength(short, scores, { ...usual, count: 2, total: 4 }), null);
});

test("une partition retouchée est seulement signalée", () => {
  const edited = { ...short, abc: write(4, "E") };
  assert.equal(compareLength(edited, scores, usual).isSure, false);
});

test("sans numéro, un seul morceau possible, dans la bonne tonalité", () => {
  const tune = { rhythm: "single reel", key: "G maj" };
  const record = { rhythm: "reel", key: "G maj" };
  assert.equal(findOnlyRecord(tune, [record, { rhythm: "jig", key: "G maj" }]), record);
  assert.equal(findOnlyRecord(tune, [record, { ...record }]), null);
  assert.equal(findOnlyRecord(tune, [{ rhythm: "reel", key: "D maj" }]), null);
});
