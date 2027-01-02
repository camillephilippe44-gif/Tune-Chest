/** Céilí : tours partiels, morceaux sans partition, danses sans durée fixe. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import {
  addPart,
  countItemBars,
  describeItem,
  describeTimes,
  setTourBars,
} from "../../src/js/features/ceilidh/model/items.js";
import { isComplete } from "../../src/js/features/ceilidh/model/programs.js";
import { reuseSet } from "../../src/js/features/ceilidh/model/played-sets.js";
import { listProblems } from "../../src/js/features/ceilidh/model/repeats.js";

const TUNES = { 1: { id: "1", title: "Alpha", rhythm: "reel", bars: 32, key: "G maj" } };
provide({ findTune: (id) => TUNES[id] });

test("une partie en moins : 2 tours trois quarts", () => {
  const item = { id: "1", k: 3 };
  addPart(item, -1);
  assert.equal(countItemBars(item), 88);
  assert.equal(describeTimes(item), "×3 − 8 mes.");
  addPart(item, 1);
  assert.deepEqual(item, { id: "1", k: 3 });
});

test("les mesures d'un tour ne sont gardées que si elles diffèrent du catalogue", () => {
  const item = { id: "1", k: 4 };
  setTourBars(item, 16);
  assert.equal(countItemBars(item), 64);
  setTourBars(item, 32);
  assert.equal("m" in item, false);
});

test("un morceau sans partition compte dans la figure et dans les doublons", () => {
  const bravo = { t: "Bravo", m: 32, k: 2 };
  assert.equal(describeItem(bravo).title, "Bravo");
  const figure = { r: "reel", bars: 160, items: [{ id: "1", k: 3 }, bravo] };
  assert.ok(isComplete(figure));
  const dance = { r: "reel", bars: 0, items: [{ t: "Bravo", k: 1 }] };
  const program = { sets: [{ name: "Essai", figs: [figure, dance] }] };
  const problems = listProblems(program);
  assert.equal(problems.length, 1);
  assert.equal(problems[0].title, "Bravo");
});

test("un set repris garde les tours partiels et les remarques", () => {
  const items = [
    { id: "1", k: 3, b: -8, n: "partir sur B" },
    { t: "Bravo", m: 32, k: 2 },
  ];
  const played = { name: "Essai", figs: [{ r: "reel", bars: 152, items }] };
  const set = { name: "Essai", figs: [] };
  assert.deepEqual(reuseSet({ sets: [set] }, set, { set: played, program: {} }), []);
  assert.deepEqual(set.figs[0].items, items);
});
