/** Céilí : tours partiels, morceaux sans partition, danses sans durée fixe. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import {
  changeTimes,
  countItemBars,
  describeItem,
  describeTimes,
  setTourBars,
  toggleUnit,
} from "../../src/js/features/ceilidh/model/items.js";
import { isComplete, isSuspectOn } from "../../src/js/features/ceilidh/model/programs.js";
import { reuseSet } from "../../src/js/features/ceilidh/model/played-sets.js";
import { listProblems } from "../../src/js/features/ceilidh/model/repeats.js";

const TUNES = { 1: { id: "1", title: "Alpha", rhythm: "reel", bars: 32, key: "G maj" } };
provide({ findTune: (id) => TUNES[id] });

test("deux tours, puis le A seulement ; tout se remet", () => {
  const item = { id: "1", k: 3 };
  toggleUnit(item, 2, 3);
  toggleUnit(item, 2, 2);
  assert.deepEqual(item, { id: "1", k: 3, p: [[], [], [2, 3]], b: -16 });
  assert.equal(countItemBars(item), 80);
  assert.equal(describeTimes(item), "×2 + AA′");
  changeTimes(item, 1);
  assert.equal(describeTimes(item), "×2 + AA′ + ×1");
  changeTimes(item, -1);
  toggleUnit(item, 2, 2);
  toggleUnit(item, 2, 3);
  assert.deepEqual(item, { id: "1", k: 3 });
});

test("un tour dont on enlève tout disparaît, sauf le dernier", () => {
  const item = { id: "1", k: 2 };
  for (const unit of [0, 1, 2, 3]) toggleUnit(item, 0, unit);
  assert.deepEqual(item, { id: "1", k: 1 });
  for (const unit of [0, 1, 2, 3]) toggleUnit(item, 0, unit);
  assert.equal(describeTimes(item), "B′");
});

test("mesures en moins sans dire laquelle, puis précisées ; un tour plus court efface les parties", () => {
  const item = { id: "1", k: 3, b: -8 };
  assert.equal(describeTimes(item), "×3 − 8 mes.");
  toggleUnit(item, 0, 0);
  assert.equal(describeTimes(item), "A′BB′ + ×2");
  assert.equal(countItemBars(item), 88);
  setTourBars(item, 16);
  assert.deepEqual(item, { id: "1", k: 3, m: 16 });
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

test("un air d'un autre rythme que la figure est signalé", () => {
  const findRhythms = (rhythm) =>
    listProblems({
      sets: [{ name: "Essai", figs: [{ r: rhythm, bars: 0, items: [{ id: "1" }] }] }],
    })
      .filter(({ rhythm: own }) => own)
      .map(({ rhythm: own, wanted }) => [own, wanted]);
  assert.deepEqual(findRhythms("reel"), []);
  assert.deepEqual(findRhythms("slide"), [["reel", "slide"]]);
  assert.ok(isSuspectOn("slide", "jig"));
  assert.ok(!isSuspectOn("jig", "slide"));
  assert.ok(!isSuspectOn("reel", "single reel"));
});
