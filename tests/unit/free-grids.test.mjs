/** Grilles libres d'un morceau : plusieurs versions, étoile, et parties comptées par défaut. */
import assert from "node:assert/strict";
import test from "node:test";
import { countPartsAndBars } from "../../src/js/core/tunes/measure-tune.js";
import { listParts } from "../../src/js/features/grids/model/parts.js";
import { createBlankGrid, readStructure } from "../../src/js/features/grids/model/structure.js";
import {
  addFreeGrid,
  hasFreeGrid,
  isFreeGridFavorite,
  listFreeGrids,
  removeEmptyFreeGrids,
  setFreeGridFavorite,
  setFreeGrids,
} from "../../src/js/shared/free-grids.js";

const sheet = (name) => ({ e: [{ id: name }] });
const BAR = "ABcd efge|";
const HEAD = "X:1\nT:Essai\nM:4/4\nL:1/8\nK:D\n";
const count = (music) => countPartsAndBars(HEAD + music);
const countLabels = (grid) => new Set(listParts(grid).map(({ part }) => part)).size;

test("un morceau garde plusieurs grilles libres, et aucune feuille vide", () => {
  const tune = { zg: sheet("a") };
  assert.equal(addFreeGrid(tune), 1);
  assert.equal(listFreeGrids(tune).length, 2);
  removeEmptyFreeGrids(tune);
  assert.deepEqual(tune, { zg: sheet("a") });
  setFreeGrids(tune, [sheet("b"), sheet("a")]);
  assert.deepEqual(tune, { zg: sheet("b"), zgo: [sheet("a")] });
});

test("supprimer la dernière grille libre ne laisse aucune trace", () => {
  const tune = { zg: sheet("a"), zgf: 1 };
  setFreeGrids(tune, []);
  assert.deepEqual(tune, {});
  assert.equal(hasFreeGrid(tune), false);
});

test("l'étoile va à la grille libre s'il n'y a pas de grille en mesures, ou si on la choisit", () => {
  const tune = { zg: sheet("a") };
  assert.equal(isFreeGridFavorite(tune), true);
  tune.grid = { m: [["G"]] };
  assert.equal(isFreeGridFavorite(tune), false);
  setFreeGridFavorite(tune, true);
  assert.equal(isFreeGridFavorite(tune), true);
});

test("un morceau écrit d'un seul tenant a au moins deux parties", () => {
  assert.deepEqual(count(BAR.repeat(16)), { parts: 2, bars: 16 });
  assert.deepEqual(count(BAR.repeat(32)), { parts: 2, bars: 32 });
  assert.deepEqual(count(BAR.repeat(48)), { parts: 3, bars: 48 });
  assert.deepEqual(count(`|:${BAR.repeat(16)}:|`), { parts: 2, bars: 32 });
  assert.deepEqual(count(`|:${BAR.repeat(8)}:|`), { parts: 1, bars: 16 });
});

test("« :: » et une reprise qui s'ouvre séparent deux parties ; une levée n'en est pas une", () => {
  const part = BAR.repeat(8).slice(0, -1);
  assert.deepEqual(count(`|:${part}::${part}:|`), { parts: 2, bars: 32 });
  const endings = `${BAR.repeat(7)}1 ABcd efge:|2 ABcd efge`;
  assert.deepEqual(count(`|:${endings}|:${part}:|`), { parts: 2, bars: 32 });
  assert.deepEqual(count(`AB|:${part}:|\n|:${part}:|`), { parts: 2, bars: 32 });
});

test("les lettres d'une grille : deux parties par défaut", () => {
  const grid = (bars, rep) => ({ m: Array.from({ length: bars }, () => ["G"]), k: 4, rep });
  assert.equal(countLabels(grid(16)), 2);
  assert.equal(countLabels(grid(32)), 2);
  assert.equal(countLabels(grid(16, [2, 2])), 2);
  assert.equal(countLabels(grid(33)), 2);
  assert.equal(countLabels(grid(48)), 3);
  assert.equal(listParts(grid(4)), null);
});

test("sans partition : deux parties de 8 mesures, jouées deux fois sauf en single reel", () => {
  assert.equal(readStructure(""), null);
  const reel = createBlankGrid({ rhythm: "reel", abc: "" });
  assert.deepEqual([reel.m.length, reel.rep], [16, [2, 2]]);
  const single = createBlankGrid({ rhythm: "single reel", abc: "" });
  assert.deepEqual([single.m.length, single.rep], [16, undefined]);
});
