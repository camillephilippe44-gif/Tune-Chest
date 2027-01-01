/** Rythme calculé d'après le nombre de notes dans la mesure. */
import assert from "node:assert/strict";
import test from "node:test";
import { listHabits } from "../../src/js/features/scores/editor/handwriting/habits.js";
import { shareBar } from "../../src/js/features/scores/editor/handwriting/rhythm.js";

const free = (length = 1) => ({ length, isFixed: false });
const fixed = (length) => ({ length, isFixed: true });
const share = (count, total, options) =>
  shareBar(
    Array.from({ length: count }, () => free()),
    total,
    options,
  )?.join(" ");

test("mesure à 4 temps : 8 croches, 4 noires, 2 blanches, 1 ronde", () => {
  assert.equal(share(8, 8), "1 1 1 1 1 1 1 1");
  assert.equal(share(4, 8), "2 2 2 2");
  assert.equal(share(2, 8), "4 4");
  assert.equal(share(1, 8), "8");
});

test("les autres nombres de notes remplissent toujours la mesure", () => {
  assert.equal(share(3, 8), "2 2 4");
  assert.equal(share(6, 8), "2 1 1 2 1 1");
  assert.equal(share(7, 8), "2 1 1 1 1 1 1");
  for (const total of [4, 6, 8, 9, 12]) {
    for (let count = 1; count <= total; count++) {
      for (const isCompound of [false, true]) {
        const notes = Array.from({ length: count }, () => free());
        const lengths = shareBar(notes, total, { isCompound });
        if (total === 9 && count === 1) continue;
        assert.ok(lengths, `${count} notes dans ${total}`);
        assert.equal(
          lengths.reduce((sum, length) => sum + length, 0),
          total,
        );
      }
    }
  }
});

test("jig : 2 noires pointées, noire croche noire croche", () => {
  const options = { isCompound: true };
  assert.equal(share(6, 6, options), "1 1 1 1 1 1");
  assert.equal(share(2, 6, options), "3 3");
  assert.equal(share(4, 6, options), "2 1 2 1");
  assert.equal(share(1, 6, options), "6");
});

test("valse : 3 noires, 1 blanche pointée, 2 notes", () => {
  assert.equal(share(3, 6), "2 2 2");
  assert.equal(share(1, 6), "6");
  assert.equal(share(6, 6), "1 1 1 1 1 1");
});

test("une note pointée raccourcit la suivante ; une note retirée allonge sa voisine", () => {
  const quarters = [fixed(3), free(2), free(2), free(2)];
  assert.equal(shareBar(quarters, 8, { near: 0 }).join(" "), "3 1 2 2");
  const second = [free(2), fixed(3), free(2), free(2)];
  assert.equal(shareBar(second, 8, { near: 1 }).join(" "), "2 3 1 2");
  const eighths = [fixed(1.5), ...Array.from({ length: 7 }, () => free())];
  assert.equal(shareBar(eighths, 8, { near: 0 }).join(" "), "1.5 0.5 1 1 1 1 1 1");
  const seven = Array.from({ length: 7 }, () => free());
  assert.equal(shareBar(seven, 8, { near: 4 }).join(" "), "1 1 1 1 2 1 1");
  assert.equal(shareBar([fixed(4), free(2), free(4)], 8, { near: 0 }).join(" "), "4 2 2");
});

test("habitudes : chaque découpage a le bon nombre de notes et remplit la mesure", () => {
  const first = (rhythm, count, total, more) =>
    listHabits(rhythm, { count, total, ...more })[0]?.join(" ");
  assert.equal(first("reel", 7, 8), "1 1 1 1 2 1 1");
  assert.equal(first("reel", 7, 8, { isEnding: true }), "1 1 1 1 1 1 2");
  assert.equal(first("jig", 5, 6, { isCompound: true }), "2 1 1 1 1");
  assert.equal(first("jig", 4, 6, { isCompound: true, isEnding: true }), "1 1 1 3");
  assert.equal(first("slip jig", 6, 9, { isCompound: true }), "2 1 2 1 2 1");
  assert.equal(first("slide", 8, 12, { isCompound: true }), "2 1 2 1 2 1 2 1");
  assert.equal(first("polka", 3, 4), "2 1 1");
  assert.equal(first("waltz", 2, 6), "4 2");
  assert.equal(first("mazurka", 4, 6), "1 1 2 2");
  assert.equal(first("hornpipe", 4, 6), undefined);
});
