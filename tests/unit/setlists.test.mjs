/** Setlists : ordre des éléments (items.js) et PDF (pdf.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  canPlaceBefore,
  describePresenter,
  duplicateSetlist,
  moveItem,
  shiftItem,
} from "../../src/js/features/setlists/items.js";
import { wrapText } from "../../src/js/features/setlists/pdf-writer.js";
import { createSetlistPdf } from "../../src/js/features/setlists/pdf.js";

const move = (from, before) => {
  const items = ["a", "b", "c", "d"];
  moveItem(items, from, before);
  return items.join("");
};

test("déplace un élément juste avant la place choisie", () => {
  assert.equal(move(0, 2), "bacd");
  assert.equal(move(0, 4), "bcda");
  assert.equal(move(3, 0), "dabc");
  assert.equal(canPlaceBefore(1, 1), false);
  assert.equal(canPlaceBefore(1, 2), false);
  assert.equal(canPlaceBefore(1, 3), true);
  assert.equal(canPlaceBefore(-1, 3), false);
});

test("monter le premier ou descendre le dernier ne fait rien", () => {
  const items = ["a", "b"];
  assert.equal(shiftItem(items, 0, -1), false);
  assert.equal(shiftItem(items, 1, 1), false);
  assert.equal(shiftItem(items, 1, -1), true);
  assert.deepEqual(items, ["b", "a"]);
});

test("une copie n'est plus partagée, et ne touche pas l'original", () => {
  const original = { id: 1, name: "Bal", items: [{ k: "t" }], sh: { id: 9 }, shb: {} };
  const copy = duplicateSetlist(original, 2);
  assert.deepEqual(copy, { id: 2, name: "Bal (copie)", items: [{ k: "t" }] });
  assert.notEqual(copy.items[0], original.items[0]);
});

test("présentateur et pense-bête", () => {
  assert.equal(describePresenter({ who: "Ana", txt: "Accorder" }), "Ana / Accorder");
  assert.equal(describePresenter({ who: "", txt: "Accorder" }), "Accorder");
});

const readPdf = (setlist) => String.fromCharCode(...createSetlistPdf(setlist));

test("le PDF contient les titres, et la table des objets est juste", () => {
  const pdf = readPdf({
    name: "Concert (été)",
    event: "12 mars",
    lines: [
      { k: "s", num: 1, title: "L’Air", who: "Ana" },
      { k: "t", title: "Pause" },
    ],
  });
  assert.match(pdf, /^%PDF-1\.4\n/);
  assert.match(pdf, /\(Concert \\\(été\\\)\) Tj/);
  assert.match(pdf, /\(L'Air\) Tj/);
  const positions = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map(([, value]) => Number(value));
  assert.equal(positions.length, 6);
  positions.forEach((position, index) => assert.ok(pdf.startsWith(`${index + 1} 0 obj`, position)));
});

test("une longue setlist prend plusieurs pages", () => {
  const lines = Array.from({ length: 40 }, (_, i) => ({ k: "s", num: i + 1, title: "Suite" }));
  assert.match(readPdf({ name: "Longue", lines }), /\/Count 2 /);
});

test("les lignes sont coupées entre les mots", () => {
  const font = { size: 10, bold: false };
  assert.deepEqual(wrapText("un deux trois\nfin", font, 40), ["un deux", "trois", "fin"]);
});
