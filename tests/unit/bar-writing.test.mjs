/** Écrire les accords d'une grille à la suite : découpage choisi avant, mesure suivante une fois plein. */
import assert from "node:assert/strict";
import test from "node:test";
import { createBarWriting } from "../../src/js/features/grids/model/bar-writing.js";
import {
  createSelection,
  selectBar,
  selectRange,
} from "../../src/js/features/grids/model/selection.js";
import { findNextPart } from "../../src/js/shared/music/bar-places.js";

const ONE = [0];
const TWO = [0, 1];
const THREE_ONE = [0, "%", "%", 1];
const FOUR = [0, 1, 2, 3];

function start(...bars) {
  const grid = { m: bars };
  const selection = createSelection();
  return { grid, selection, writing: createBarWriting({ grid, selection }) };
}

test("sans découpage, un accord remplit la mesure et la suivante est choisie", () => {
  const { grid, selection, writing } = start([], [], []);
  assert.equal(writing.write("D"), true);
  assert.equal(writing.write("G"), true);
  assert.deepEqual(grid.m, [["D"], ["G"], []]);
  assert.equal(selection.current, 2);
});

test("la dernière mesure reste choisie", () => {
  const { grid, selection, writing } = start([]);
  assert.equal(writing.write("D"), false);
  writing.write("G");
  assert.deepEqual(grid.m, [["G"]]);
  assert.equal(selection.current, 0);
});

test("la mesure découpée se remplit avant de passer à la suivante", () => {
  const { grid, selection, writing } = start([], []);
  writing.chooseSplit(THREE_ONE);
  assert.equal(writing.write("D"), false);
  assert.deepEqual(grid.m[0], ["D"]);
  assert.deepEqual(writing.getPlaces().bar, ["D", "%", "%", ""]);
  assert.equal(writing.write("A"), true);
  assert.deepEqual(grid.m, [["D", "%", "%", "A"], []]);
  assert.equal(selection.current, 1);
});

test("le type se change encore après le passage à la mesure suivante", () => {
  const { grid, selection, writing } = start([], []);
  writing.write("D");
  assert.equal(
    writing.changeLast((chord) => `${chord}7`),
    "D7",
  );
  assert.deepEqual(grid.m, [["D7"], []]);
  assert.equal(selection.current, 1);
  writing.erase();
  assert.deepEqual(grid.m, [[], []]);
  assert.equal(selection.current, 0);
});

test("toucher une place la remplace, puis on continue", () => {
  const { grid, selection, writing } = start(["D", "G"], []);
  writing.choosePart(1);
  assert.equal(writing.write("A"), true);
  assert.deepEqual(grid.m[0], ["D", "A"]);
  assert.equal(selection.current, 1);
});

test("un découpage pour plusieurs mesures, sans perdre d'accord", () => {
  const { grid, selection, writing } = start([], ["D", "G", "A", "D"], [], []);
  selectRange(selection, 0, 2);
  writing.chooseSplit(TWO);
  assert.equal(selection.range, null);
  assert.deepEqual(writing.getBarAt(0), ["", ""]);
  assert.deepEqual(writing.getBarAt(1), ["D", "G", "A", "D"]);
  assert.deepEqual(writing.getBarAt(2), ["", ""]);
  assert.deepEqual(grid.m, [[], ["D", "G", "A", "D"], [], []]);
  writing.write("E");
  writing.write("B");
  assert.deepEqual(grid.m[0], ["E", "B"]);
  selectBar(selection, 2);
  writing.reset();
  writing.write("C");
  assert.equal(selection.current, 2);
});

test("effacer revient en arrière, puis enlève le découpage d'une mesure vide", () => {
  const { grid, writing } = start([], []);
  writing.chooseSplit(FOUR);
  writing.write("D");
  writing.erase();
  assert.deepEqual(writing.getPlaces().bar, ["", "", "", ""]);
  writing.erase();
  assert.deepEqual(writing.getPlaces().bar, []);
  assert.deepEqual(grid.m[0], []);
  writing.chooseSplit(ONE);
  assert.deepEqual(grid.m[0], []);
});

test("une mesure changée autrement repart de ce qui y est écrit", () => {
  const { grid, writing } = start([], []);
  writing.chooseSplit(TWO);
  grid.m[0] = ["Em"];
  assert.deepEqual(writing.getPlaces().bar, ["Em"]);
});

test("part suivante : la prochaine vide, puis la première vide, puis la suivante", () => {
  assert.equal(findNextPart(["D", "", ""], 0), 1);
  assert.equal(findNextPart(["", "", "D"], 2), 0);
  assert.equal(findNextPart(["D", "G"], 0), 1);
  assert.equal(findNextPart(["D", "G"], 1), -1);
});
