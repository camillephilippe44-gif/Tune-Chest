/** Entraînement : découpe des partitions et tempo de chaque tour (js/features/training/). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCallAndResponse, splitParts } from "../../src/js/features/training/abc-parts.js";
import { planTempo } from "../../src/js/features/training/tempo-plan.js";

const HEADER = "X:1\nT:Air\nM:6/8\nL:1/8\nK:G";
const writeTune = (music) => `${HEADER}\n${music}`;
const listParts = (music) =>
  splitParts(writeTune(music)).map(({ name, abc }) => [name, abc.slice(HEADER.length).trim()]);

test("parties : une par reprise ou double barre", () => {
  assert.deepEqual(listParts("|:GAB c3:|\n|:def g3:|"), [
    ["A", "|:GAB c3:|"],
    ["B", "|:def g3:|"],
  ]);
  assert.deepEqual(listParts("GAB c3||def g3|]").length, 2);
});

test("parties : la 2e fin reste avec sa partie, « :: » ouvre la suivante", () => {
  assert.deepEqual(listParts("|:GAB|1 c3:|2 d3||efg|]"), [
    ["A", "|:GAB|1 c3:|2 d3||"],
    ["B", "efg|]"],
  ]);
  assert.deepEqual(listParts("|:GAB::def:|")[1], ["B", "|:def:|"]);
});

test("parties : lignes P:, et rien si la partition n'a qu'une partie", () => {
  assert.deepEqual(listParts("P:A\nGAB|\nP:B\ndef|"), [
    ["A", "GAB|"],
    ["B", "def|"],
  ]);
  assert.deepEqual(listParts("GAB c3|def g3"), []);
  assert.deepEqual(splitParts("sans tonalité"), []);
});

test("question-réponse : chaque phrase est suivie d'autant de silence", () => {
  const abc = createCallAndResponse(writeTune("|:GAB c3|def g3:|\nw: la la"), 1, 2);
  assert.equal(abc, `${HEADER}\nGAB c3|z6|\nGAB c3|z6|\ndef g3|z6|\ndef g3|z6|\n`);
});

test("tempo : monte par paliers, sans dépasser l'arrivée", () => {
  const { loops, getPercent } = planTempo({ t0: 60, t1: 100, st: 15, ev: 2 });
  assert.equal(loops, 10);
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(getPercent), [60, 60, 75, 75, 90, 100]);
});

test("tempo : « + 0 % » boucle sans accélérer, l'arrivée ne descend pas sous le départ", () => {
  const plan = planTempo({ t0: 90, t1: 50, st: 0, ev: 2 });
  assert.equal(plan.loops, 40);
  assert.equal(plan.getPercent(39), 90);
});
