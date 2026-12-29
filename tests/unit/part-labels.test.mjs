/** Hauteur des lettres A et B d'une grille (src/js/features/grids/model/part-labels.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  canMovePart,
  getPartPosition,
  movePart,
} from "../../src/js/features/grids/model/part-labels.js";

const part = { group: "0", rowCount: 2 };

test("une lettre monte d'une demi-ligne, puis redevient centrée sans rien garder", () => {
  const grid = {};
  assert.equal(getPartPosition(grid, "0", 2), 1);
  movePart(grid, part, -1);
  assert.deepEqual(grid.pl, { 0: 0 });
  assert.equal(canMovePart(grid, part, -1), false);
  movePart(grid, part, 1);
  assert.equal(grid.pl, undefined);
});

test("une partie raccourcie garde sa lettre devant ses lignes ; une seule ligne ne bouge pas", () => {
  assert.equal(getPartPosition({ pl: { 0: 6 } }, "0", 2), 2);
  assert.equal(canMovePart({}, { group: "0", rowCount: 1 }, 1), false);
});
