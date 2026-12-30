/** Comparer deux grilles libres (src/js/features/free-sheet/comparison/compare.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { compareSheets } from "../../src/js/features/free-sheet/comparison/compare.js";

let count = 0;
const readBars = (text) => text.split("|").map((bar) => bar.trim().split(/\s+/).filter(Boolean));
const block = (text, label) => ({
  id: `b${++count}`,
  k: "s",
  m: readBars(text),
  ...(label && { lb: label }),
});
const title = (text) => ({ id: `t${++count}`, k: "h", tx: text });
const sheet = (...elements) => ({ e: elements });
const listChanged = ({ changed }) => changed.map(({ barIndex, chords }) => [barIndex, chords]);

test("seules les mesures aux accords différents ressortent", () => {
  const result = compareSheets(sheet(block("D | G | A | D")), sheet(block("D | Em | A | D A")));
  assert.deepEqual(listChanged(result), [
    [1, ["Em"]],
    [3, ["D", "A"]],
  ]);
  assert.equal(result.count, 2);
});

test("couleur, accord répété, mesure tenue, dièse ou bémol : les mêmes accords", () => {
  const mine = sheet(block("D | D | G! | Bb"));
  const theirs = sheet(block("D D | % | G | A#"));
  assert.equal(compareSheets(mine, theirs).count, 0);
});

test("les blocs peuvent être découpés autrement", () => {
  const mine = sheet(block("D | G | A | D | Em | G | A | D"));
  const theirs = sheet(block("D | G | A | D", "A"), block("Em | C | A | D", "B"));
  assert.deepEqual(listChanged(compareSheets(mine, theirs)), [[5, ["C"]]]);
});

test("une partie en plus chez l'un ne décale pas la suite", () => {
  const mine = sheet(title("Couplet"), block("D | G | A | D"), title("Break"), block("Em | Em"));
  const theirs = sheet(
    title("Intro"),
    block("D | D"),
    title("couplet"),
    block("D | G | A7 | D"),
    title("Break"),
    block("Em | C"),
  );
  const result = compareSheets(mine, theirs);
  assert.deepEqual(result.missing, [{ elementId: null, bars: [["D"], ["D"]] }]);
  assert.deepEqual(listChanged(result), [
    [2, ["A7"]],
    [1, ["C"]],
  ]);
});

test("une mesure que l'autre n'a pas, et deux grilles sans rapport", () => {
  const mine = sheet(block("D | G | A | D | Bm"));
  assert.deepEqual(listChanged(compareSheets(mine, sheet(block("D | G | A | D")))), [[4, null]]);
  const far = compareSheets(mine, sheet(block("F | Cm | Eb | F | Gm | Cm | F | Bb")));
  assert.equal(far.isClose, false);
  assert.equal(compareSheets(mine, sheet()).count, 5);
});
