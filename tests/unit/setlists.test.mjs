/** Setlists : ordre des éléments (items.js) et PDF (pdf.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { duplicateSetlist, moveItem } from "../../src/js/features/setlists/items.js";
import {
  assignPresenterColors,
  splitPresenters,
} from "../../src/js/shared/transition/presenters.js";
import { cutTexts } from "../../src/js/features/setlists/one-line.js";
import { findLargestScale, paginate } from "../../src/js/shared/print/pagination.js";
import { createImagePdf } from "../../src/js/shared/print/pdf-writer.js";

const move = (from, to) => {
  const items = ["a", "b", "c", "d"];
  moveItem(items, from, to);
  return items.join("");
};

test("déplace un élément à la place choisie", () => {
  assert.equal(move(0, 1), "bacd");
  assert.equal(move(0, 3), "bcda");
  assert.equal(move(3, 0), "dabc");
  assert.equal(move(2, 2), "abcd");
});

test("une copie n'est plus partagée, et ne touche pas l'original", () => {
  const original = { id: 1, name: "Bal", items: [{ k: "t" }], sh: { id: 9 }, shb: {} };
  const copy = duplicateSetlist(original, 2);
  assert.deepEqual(copy, { id: 2, name: "Bal (copie)", items: [{ k: "t" }] });
  assert.notEqual(copy.items[0], original.items[0]);
});

test("qui présente : prénoms séparés, une couleur différente pour chacun", () => {
  assert.deepEqual(splitPresenters(" Rémi, Tom + Ana "), ["Rémi", "Tom", "Ana"]);
  assert.deepEqual(splitPresenters(undefined), []);
  const getColor = assignPresenterColors(["Tom", "Kam"], [{ who: "Rémi, Tom" }, {}]);
  assert.equal(new Set(["Kam", "Tom", "Rémi"].map(getColor)).size, 3);
  const sameBand = assignPresenterColors(["Kam", "Tom"], [{ who: "Rémi" }]);
  assert.equal(sameBand("Rémi"), getColor("Rémi"));
});

test("le PDF a une image par page, et la table des objets est juste", () => {
  const image = { data: "\xff\xd8image\xff", width: 200, height: 300 };
  const pdf = String.fromCharCode(...createImagePdf([image, image]));
  assert.match(pdf, /^%PDF-1\.4\n/);
  assert.match(pdf, /\/Count 2 /);
  assert.match(pdf, /\/MediaBox \[0 0 595 842\]/);
  const landscape = String.fromCharCode(...createImagePdf([image], { isLandscape: true }));
  assert.match(landscape, /\/MediaBox \[0 0 842 595\]/);
  assert.equal(pdf.split(image.data).length, 3);
  const positions = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map(([, value]) => Number(value));
  assert.equal(positions.length, 8);
  positions.forEach((position, index) => assert.ok(pdf.startsWith(`${index + 1} 0 obj`, position)));
});

test("une setlist se partage entre les pages sans couper un titre", () => {
  const blocks = [0, 40, 80, 120].map((top) => ({ top, bottom: top + 35 }));
  assert.deepEqual(paginate(blocks, 200), [{ top: 0, first: 0, last: 3 }]);
  assert.deepEqual(paginate(blocks, 100), [
    { top: 0, first: 0, last: 1 },
    { top: 80, first: 2, last: 3 },
  ]);
  const scale = findLargestScale((candidate) => candidate <= 0.8, { min: 0.2, max: 1.4 });
  assert.ok(scale <= 0.8 && scale > 0.78);
});

test("une seule ligne : la fin des titres devient « … », sans barre orpheline", () => {
  const texts = ["Tam Lin /", "Cooley's"];
  assert.deepEqual(cutTexts(texts, 17), texts);
  assert.deepEqual(cutTexts(texts, 12), ["Tam Lin /", "Coo…"]);
  assert.deepEqual(cutTexts(texts, 9), ["Tam Lin…"]);
  assert.deepEqual(cutTexts(texts, 0), ["…"]);
});
