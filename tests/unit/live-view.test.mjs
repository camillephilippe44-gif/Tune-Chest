/** Ce que je vois dans le Live, morceaux de grille ou de partition, partitions libres. */
import "./setup.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { listPieces, takePieces } from "../../src/js/features/free-sheet/pieces.js";
import { fillRest } from "../../src/js/features/scores/editor/operations/fill-rests.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import {
  choosePieces,
  forgetOwnParts,
  getPieces,
  listLiveParts,
  showByDefault,
  showInLive,
  SONGS,
} from "../../src/js/services/my-live.js";
import {
  CAPO,
  FREE_GRID,
  FREE_SCORE,
  GRID,
  LYRICS,
  SCORES,
} from "../../src/js/services/my-practice.js";
import {
  findMySheet,
  getMySheet,
  getSheetHolder,
  getSuiteKey,
  moveOldSheet,
} from "../../src/js/services/my-scores.js";
import { countScoreRows, takeScoreRows } from "../../src/js/shared/abc/score-rows.js";
import { getStageTheme, isStageDark, toggleStageTheme } from "../../src/js/shared/stage-theme.js";

beforeEach(() => {
  delete getCatalogue().mySets;
});

test("Live : mon réglage de départ vaut partout, sauf pour un titre réglé à part", () => {
  const available = [LYRICS, GRID, SCORES];
  assert.deepEqual(listLiveParts("song/a", SONGS, available), [LYRICS, GRID]);
  showByDefault(SONGS, LYRICS, false);
  assert.deepEqual(listLiveParts("song/a", SONGS, available), [GRID]);
  showInLive("song/b", SONGS, SCORES, true);
  showInLive("song/b", SONGS, GRID, false);
  assert.deepEqual(listLiveParts("song/b", SONGS, available), [SCORES]);
  forgetOwnParts("song/b");
  assert.deepEqual(listLiveParts("song/b", SONGS, available), [GRID]);
});

test("Live : un titre qui n’a rien de mon réglage montre ce qu’il a, jamais une page vide", () => {
  showByDefault(SONGS, GRID, false);
  assert.deepEqual(listLiveParts("song/a", SONGS, [GRID]), [GRID]);
  showInLive("song/a", SONGS, GRID, false);
  assert.deepEqual(listLiveParts("song/a", SONGS, [GRID]), []);
});

test("Live : les morceaux choisis sont retenus ; aucun choix, c’est tout", () => {
  choosePieces("gz1", GRID, ["x:1"]);
  assert.deepEqual(getPieces("gz1", GRID), ["x:1"]);
  choosePieces("gz1", GRID, []);
  assert.deepEqual(getPieces("gz1", GRID), []);
});

test("grille : une ligne ou un bloc seul ; un nom disparu ne cache rien", () => {
  const bars = Array.from({ length: 8 }, (_, index) => [String(index)]);
  const sheet = {
    e: [
      { id: "a", k: "s", m: bars },
      { id: "b", k: "h", tx: "Break" },
    ],
  };
  assert.deepEqual(listPieces(sheet), ["a:0", "a:1", "b"]);
  const { e: elements } = takePieces(sheet, ["a:1", "b"]);
  assert.deepEqual(
    elements.map(({ k, m }) => [k, m?.length]),
    [
      ["s", 4],
      ["h", undefined],
    ],
  );
  assert.deepEqual(elements[0].m[0], ["4"]);
  assert.equal(takePieces(sheet, ["disparu"]), sheet);
});

test("partition : seules les lignes voulues, avec l’en-tête", () => {
  const abc = "X:1\nM:4/4\nL:1/4\nK:D\nD4|E4|F4|G4|\nA4|B4|c4|d4|\n";
  assert.equal(countScoreRows(abc), 2);
  const second = takeScoreRows(abc, [1]);
  assert.match(second, /K:D/);
  assert.match(second, /A4/);
  assert.doesNotMatch(second, /E4/);
});

test("feuilles libres : gardées avec mes notes, une partition et une grille par titre", () => {
  assert.equal(getMySheet("gz1", FREE_SCORE), null);
  getSheetHolder("gz1").pl = { e: [{ id: "x", k: "p", abc: "X:1\nK:D\nz8|" }] };
  assert.equal(getMySheet("gz1", FREE_SCORE).e.length, 1);
  assert.equal(getMySheet("gz1", FREE_GRID), null);
  assert.equal(getMySheet("gz2", FREE_SCORE), null);
});

test("feuille d’une setlist : on la retrouve, puis elle passe à la suite quand on l’écrit", () => {
  const place = { key: "item/x1", sheetsKey: getSuiteKey("u1") };
  getSheetHolder("item/x1").pl = { e: [{ id: "a" }] };
  assert.equal(findMySheet(place, FREE_SCORE).e.length, 1);
  moveOldSheet(place, FREE_SCORE);
  assert.equal(getMySheet("item/x1", FREE_SCORE), null);
  assert.equal(getMySheet("suite/u1", FREE_SCORE).e.length, 1);
});

test("Live : un réglage d’avant la grille libre la montre ; décochée depuis, elle reste cachée", () => {
  getSheetHolder("live").c = LYRICS;
  assert.deepEqual(listLiveParts("song/a", SONGS, [LYRICS, FREE_GRID]), [LYRICS, FREE_GRID]);
  showByDefault(SONGS, FREE_GRID, false);
  assert.deepEqual(listLiveParts("song/a", SONGS, [LYRICS, FREE_GRID]), [LYRICS]);
  showByDefault(SONGS, LYRICS, false);
  assert.deepEqual(listLiveParts("song/a", SONGS, [CAPO]), []);
});

test("clair ou sombre : un seul choix pour tous les pleins écrans", () => {
  globalThis.matchMedia ??= () => ({ matches: false });
  const before = isStageDark();
  toggleStageTheme();
  assert.equal(isStageDark(), !before);
  assert.equal(getStageTheme(), before ? "light" : "dark");
  toggleStageTheme();
  assert.equal(isStageDark(), before);
});

test("partition libre : sans silence à cet endroit, la note s’ajoute comme d’habitude", () => {
  const score = { abc: "X:1\nK:D\nD|", notes: [], selection: null };
  assert.equal(fillRest(score, { text: "D", length: 1 / 8, name: "Ré4" }), null);
});
