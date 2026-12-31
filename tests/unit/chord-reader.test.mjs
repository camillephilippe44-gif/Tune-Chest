/** Lire un accord écrit au stylet (src/js/shared/ink/chord-reader/). */
import assert from "node:assert/strict";
import test from "node:test";
import { readInk } from "../../src/js/shared/ink/chord-reader/read-ink.js";
import { SIGNS } from "../../src/js/shared/ink/chord-reader/signs.js";

const SIZE = 34;

/** Écrit ces signes côte à côte, à la taille d'une case. */
function write(signs) {
  let left = 0;
  return signs.flatMap((name) => {
    const { strokes } = SIGNS.find(({ sign }) => sign === name);
    const across = strokes.flat().map(([x]) => x);
    const down = strokes.flat().map(([, y]) => y);
    const [minX, minY] = [Math.min(...across), Math.min(...down)];
    const scale = SIZE / (Math.max(...down) - minY || 1);
    const start = left;
    left += (Math.max(...across) - minX) * scale + 5;
    return strokes.map((stroke) =>
      stroke.map(([x, y]) => [start + (x - minX) * scale, (y - minY) * scale]),
    );
  });
}

const read = (signs) =>
  readInk(write(signs), { learned: [], usualChords: ["G", "D", "Em"], isSingle: true })[0]?.text;

test("lettres seules", () => {
  for (const letter of "ABCDEFG") assert.equal(read([letter]), letter);
});

test("accords de plusieurs signes", () => {
  assert.equal(read(["E", "m"]), "Em");
  assert.equal(read(["A", "7"]), "A7");
});
