/** Dupliquer des mesures, et les choisir par un appui long. */
import assert from "node:assert/strict";
import test from "node:test";
import { duplicateBars } from "../../src/js/features/grids/model/bar-edits.js";
import { getRepeat, setRepeats } from "../../src/js/features/grids/model/blocks.js";
import {
  createSelection,
  keepInside,
  listSelected,
  selectFrom,
  touchBar,
} from "../../src/js/features/grids/model/selection.js";
import { placeCopies } from "../../src/js/shared/music/bar-copies.js";

test("la copie remplit les mesures vides qui suivent, même découpées", () => {
  const bars = [["D"], ["G"], [], ["", ""], ["A"]];
  assert.equal(placeCopies(bars, 2, [["D"], ["G"]]), 0);
  assert.deepEqual(bars, [["D"], ["G"], ["D"], ["G"], ["A"]]);
});

test("la copie n'écrase jamais un accord : elle ajoute des mesures", () => {
  const bars = [["D"], ["G"], [], ["A"]];
  assert.equal(placeCopies(bars, 2, [["D"], ["G"]]), 2);
  assert.deepEqual(bars, [["D"], ["G"], ["D"], ["G"], [], ["A"]]);
  const held = [["D"], ["%"]];
  placeCopies(held, 1, [["D"]]);
  assert.deepEqual(held, [["D"], ["D"], ["%"]]);
});

test("à la fin, la suite s'allonge", () => {
  const bars = [["D"], []];
  placeCopies(bars, 1, [["D"], ["G"]]);
  assert.deepEqual(bars, [["D"], ["D"], ["G"]]);
});

test("un bloc dupliqué laisse les reprises aux autres blocs", () => {
  const grid = { m: Array.from({ length: 16 }, () => ["D"]) };
  setRepeats(grid, [1, 2]);
  assert.equal(duplicateBars(grid, 0, 7), 8);
  assert.equal(grid.m.length, 24);
  assert.deepEqual(
    [0, 1, 2].map((block) => getRepeat(grid, block)),
    [1, 1, 2],
  );
  grid.m[0][0] = "G";
  assert.deepEqual(grid.m[8], ["D"]);
});

test("après un appui long, chaque toucher agrandit ou réduit depuis la première mesure", () => {
  const selection = createSelection();
  selectFrom(selection, 4, 4);
  assert.deepEqual(listSelected(selection), [4]);
  touchBar(selection, 6);
  assert.deepEqual(listSelected(selection), [4, 5, 6]);
  touchBar(selection, 2);
  assert.deepEqual(listSelected(selection), [2, 3, 4]);
  touchBar(selection, 4);
  assert.deepEqual(listSelected(selection), [4]);
  keepInside(selection, 3);
  touchBar(selection, 1);
  assert.deepEqual(listSelected(selection), [1]);
  touchBar(selection, 0);
  assert.deepEqual(listSelected(selection), [0], "la sélection multiple est finie");
});
