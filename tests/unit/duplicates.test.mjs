/** Doublons possibles. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import { completeWith, findDuplicates, keepBoth } from "../../src/js/features/duplicates/model.js";
import { countUses, replaceEverywhere } from "../../src/js/features/duplicates/uses.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";

const write = (id, title, key = "G maj", more = {}) => ({
  id,
  title,
  key,
  rhythm: "reel",
  bars: 32,
  ...more,
});
const find = (...tunes) => findDuplicates(tunes).map((pair) => pair.map(({ id }) => id));

test("même titre à une lettre près, même rythme", () => {
  assert.deepEqual(find(write(1, "Maids of Lande"), write(2, "The Maid of Lande")), [[1, 2]]);
  assert.deepEqual(find(write(1, "Vent"), write(2, "Vent", "G", { rhythm: "single reel" })), [
    [1, 2],
  ]);
  assert.deepEqual(find(write(1, "Vent du soir"), write(2, "Brise", "G", { ot: "Vent du soir" })), [
    [1, 2],
  ]);
});

test("deux tonalités, deux rythmes ou deux numéros ne sont pas des doublons", () => {
  const first = write(1, "Vent du grand soir 2");
  assert.deepEqual(find(first, write(2, "Vent du grand soir 2", "A maj")), []);
  assert.deepEqual(find(first, write(2, "Vent du grand soir 2", "G", { rhythm: "jig" })), []);
  assert.deepEqual(find(first, write(2, "Vent du grand soir 3")), []);
  assert.deepEqual(find(write(1, "Vent"), write(2, "Dent")), []);
  assert.equal(find(write(1, "Vent", "A min"), write(2, "Vent", "A dor")).length, 1);
});

test("une paire gardée n'est plus proposée", () => {
  const [first, second] = [write(1, "Vent"), write(2, "Vent")];
  keepBoth(first, second);
  assert.deepEqual(find(first, second), []);
  assert.deepEqual(find(second, first), []);
});

test("le morceau gardé reprend ce qui lui manque, pas la partition", () => {
  const kept = write(1, "Vent", "G", { comp: "", abc: "a", lvl: 2 });
  completeWith(kept, write(2, "Vents", "G", { comp: "Ana", abc: "b", lvl: 1, learn: true }));
  assert.deepEqual(kept, write(1, "Vent", "G", { comp: "Ana", abc: "a", lvl: 2 }));
});

test("le morceau gardé prend la place de l'autre partout", () => {
  const data = getCatalogue();
  const items = () => [{ k: "m", tid: "2" }];
  data.sets = [{ name: "S", ids: ["2", "9"] }];
  data.kelly = [{ sets: [{ figs: [{ items: [{ id: "2", k: 3 }, { t: "Titre" }] }] }] }];
  data.setlists = [{ items: items() }];
  data.bands = [{ sls: [{ items: items() }] }, { sh: { id: "x" }, sls: [{ items: items() }] }];
  app.changeSetTunes = (set, ids) => Object.assign(set, { ids });
  assert.deepEqual(countUses({ id: 2 }), { sets: 1, figures: 1, setlists: 2 });
  replaceEverywhere({ id: 2 }, { id: 1 });
  assert.deepEqual(data.sets[0].ids, [1, "9"]);
  assert.deepEqual(data.kelly[0].sets[0].figs[0].items[0], { id: 1, k: 3 });
  assert.equal(data.bands[1].sls[0].items[0].tid, "2");
  assert.deepEqual(countUses({ id: 2 }), { sets: 0, figures: 0, setlists: 0 });
});
