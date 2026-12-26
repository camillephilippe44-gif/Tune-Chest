/** Entraînement : tours, passages, phrases et tempo de chaque tour (js/features/training/). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCallAndResponse } from "../../src/js/features/training/phrases.js";
import {
  createPassage,
  listPartPassages,
  listTurns,
} from "../../src/js/features/training/program.js";
import { planTempo } from "../../src/js/features/training/tempo-plan.js";
import { readParts } from "../../src/js/shared/abc/parts.js";

const HEADER = "X:1\nT:Air\nM:6/8\nL:1/8\nK:G";
const writeTune = (music) => `${HEADER}\n${music}`;

test("tours : chaque morceau autant de fois que demandé", () => {
  const turns = listTurns(2, 2).map(({ piece, time }) => `${piece}.${time}`);
  assert.deepEqual(turns, ["0.0", "0.1", "1.0", "1.1"]);
});

test("passage : jusqu'à la fin de la dernière note, dans les deux sens", () => {
  const moments = [0, 0.25, 0.5, 0.75].map((time, start) => ({ start, time }));
  assert.deepEqual(createPassage(moments, 1, 0.25, 0.5), { start: 0.25, end: 0.75 });
  assert.deepEqual(createPassage(moments, 1, 0.75, 0.25), { start: 0.25, end: 1 });
});

test("passages des parties : avec leurs reprises", () => {
  const abc = writeTune("|:GAB c3|GAB c3:|\n|:def g3|e6:|");
  const music = abc.indexOf("GAB");
  const second = abc.indexOf("def");
  const moments = [
    { start: music, time: 0 },
    { start: music, time: 1.5 },
    { start: second, time: 3 },
    { start: second, time: 4.5 },
  ];
  const passages = listPartPassages(readParts(abc), moments, 6);
  assert.deepEqual(
    passages.map(({ start, end }) => [start, end]),
    [
      [0, 3],
      [3, 6],
    ],
  );
});

test("question-réponse : les noms de parties ne sont pas des notes", () => {
  const abc = createCallAndResponse(writeTune("P:A\nGAB c3|\nP:B\ndef g3|"), 1, 1);
  assert.equal(abc, `${HEADER}\nGAB c3|z6|\ndef g3|z6|\n`);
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
