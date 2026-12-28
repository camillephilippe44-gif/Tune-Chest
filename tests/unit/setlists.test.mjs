/** Setlists : ordre des éléments (items.js) et PDF (pdf.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { duplicateSetlist, moveItem } from "../../src/js/features/setlists/items.js";
import {
  assignPresenterColors,
  splitPresenters,
} from "../../src/js/shared/transition/presenters.js";
import { wrapText } from "../../src/js/features/setlists/pdf-writer.js";
import { createSetlistPdf } from "../../src/js/features/setlists/pdf.js";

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

const readPdf = (setlist) => String.fromCharCode(...createSetlistPdf(setlist));

test("le PDF contient les titres, et la table des objets est juste", () => {
  const pdf = readPdf({
    name: "Concert (été)",
    event: "12 mars",
    lines: [
      { k: "s", num: 1, title: "L’Air", speaker: "Ana" },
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
