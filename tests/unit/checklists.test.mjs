/** Listes à cocher, du groupe et personnelles (features/band/checklists/). */
import assert from "node:assert/strict";
import test from "node:test";
import { mergeChanges } from "../../src/js/shared/merge.js";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const checklists = await import("../../src/js/features/band/checklists/checklists.js");
const {
  checkItem,
  createItems,
  describeProgress,
  duplicate,
  isComplete,
  isDone,
  listSuggestions,
  moveItem,
  uncheckAll,
} = checklists;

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
  const copy = duplicate(list, "Copie", "e1");
  assert.equal(copy.ev, "e1");
  assert.equal(describeProgress(copy), "0/1");
  assert.equal(describeProgress(list), "1/1");
});

/** « Sono », avec sa sous-liste. */
function createGear() {
  const [pa, desk] = createItems(["Sono", "Console"]);
  pa.it = createItems(["Façade", "Câbles"]);
  return { id: "l1", n: "Matériel", it: [pa, desk] };
}

test("toute la sous-liste cochée coche la ligne ; en décocher une la décoche", () => {
  const [pa] = createGear().it;
  pa.it.forEach((item) => checkItem(item, true, "Tom"));
  assert.equal(isDone(pa), true);
  checkItem(pa.it[0], false);
  assert.equal(isDone(pa), false);
});

test("la ligne se coche aussi sans tout le reste, et le garde", () => {
  const [pa] = createGear().it;
  checkItem(pa, true, "Tom");
  assert.equal(isDone(pa), true);
  assert.equal(describeProgress(pa), "0/2");
  checkItem(pa, false);
  assert.equal(isDone(pa), false);
});

test("décocher une ligne complète décoche sa sous-liste ; tout décocher aussi", () => {
  const list = createGear();
  const [pa] = list.it;
  pa.it.forEach((item) => checkItem(item, true));
  checkItem(pa, false);
  assert.equal(describeProgress(pa), "0/2");
  checkItem(pa.it[0], true);
  uncheckAll(list);
  assert.equal(describeProgress(pa), "0/2");
});

test("dupliquée : la sous-liste suit, sans date ni coche", () => {
  const list = createGear();
  checkItem(list.it[0].it[0], true);
  const copy = duplicate(list, "Festival");
  assert.equal(copy.n, "Festival");
  assert.ok(!("ev" in copy));
  assert.equal(describeProgress(copy.it[0]), "0/2");
  assert.notEqual(copy.it[0].it[0].id, list.it[0].it[0].id);
});

test("propositions : ce qui manque, une seule fois, les plus utilisées d'abord", () => {
  const list = { id: "l0", it: createItems(["console"]) };
  const other = { id: "l2", it: createItems(["Cordes", "sono"]) };
  const found = listSuggestions(list, [list, other, createGear()]);
  assert.deepEqual(
    found.map(({ tx }) => tx),
    ["Sono", "Cordes"],
  );
  assert.equal(found[0].it.length, 2);
});

test("deux membres cochent en même temps dans la même sous-liste", () => {
  const base = { chk: [createGear()] };
  const [mine, theirs] = [structuredClone(base), structuredClone(base)];
  checkItem(mine.chk[0].it[0].it[0], true, "Tom");
  checkItem(theirs.chk[0].it[0].it[1], true, "Léa");
  const merged = mergeChanges(base, mine, theirs);
  assert.equal(isDone((merged.value ?? merged).chk[0].it[0]), true);
});

test("déplacer une ligne : avant une autre, à la fin, ou rien si elle n'est plus là", () => {
  const items = ["a", "b", "c"].map((id) => ({ id, tx: id }));
  const read = () => items.map(({ id }) => id).join("");
  moveItem(items, "c", "a");
  assert.equal(read(), "cab");
  moveItem(items, "c", undefined);
  assert.equal(read(), "abc");
  moveItem(items, "partie", "a");
  assert.equal(read(), "abc");
});

test("l'ordre changé ici et une ligne cochée ailleurs se gardent tous les deux", () => {
  const base = { it: createItems(["Console", "Pieds", "Câbles"]) };
  const mine = structuredClone(base);
  const theirs = structuredClone(base);
  moveItem(mine.it, mine.it[2].id, mine.it[0].id);
  checkItem(theirs.it[0], true, "Tom");
  const { it: items } = mergeChanges(base, mine, theirs);
  assert.deepEqual(
    items.map(({ tx, ok }) => [tx, Boolean(ok)]),
    [
      ["Câbles", false],
      ["Console", true],
      ["Pieds", false],
    ],
  );
});
