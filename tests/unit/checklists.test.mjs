/** Listes à cocher, du groupe et personnelles (features/band/checklists/). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const checklists = await import("../../src/js/features/band/checklists/checklists.js");
const { checkItem, copyForEvent, createItems, describeProgress, isComplete, uncheckAll } =
  checklists;

test("cocher, tout avoir, puis tout décocher", () => {
  const list = { n: "Matériel", it: createItems(["Console", "Pieds de micro"]) };
  checkItem(list.it[0], true, "Tom");
  assert.equal(describeProgress(list), "1/2");
  assert.equal(list.it[0].okb, "Tom");
  assert.equal(isComplete(list), false);
  checkItem(list.it[1], true, "");
  assert.equal(isComplete(list), true);
  assert.ok(!("okb" in list.it[1]));
  uncheckAll(list);
  assert.equal(describeProgress(list), "0/2");
  assert.ok(!("okb" in list.it[0]));
});

test("une liste vide n'est jamais complète", () => {
  assert.equal(isComplete({ it: [] }), false);
});

test("copiée pour une date : rien de coché, l'originale ne change pas", () => {
  const list = { n: "Matériel", it: createItems(["Console"]) };
  checkItem(list.it[0], true, "Tom");
  const copy = copyForEvent(list, "e1");
  assert.equal(copy.ev, "e1");
  assert.equal(describeProgress(copy), "0/1");
  assert.equal(describeProgress(list), "1/1");
});
