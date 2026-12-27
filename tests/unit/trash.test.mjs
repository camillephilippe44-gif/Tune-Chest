/** Corbeille : ce qui y entre, ce qui y reste, ce qui en sort (src/js/features/trash/entries.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  daysLeft,
  findDeleted,
  keepRecent,
  listMissing,
  putBack,
} from "../../src/js/features/trash/entries.js";

const DAY_MS = 24 * 60 * 60 * 1000;

test("trouve ce qui a disparu du catalogue, dans chaque liste", () => {
  const before = { tunes: [{ id: 1 }, { id: 2 }], sets: [{ name: "Soir", t: 5 }], songs: [] };
  const after = { tunes: [{ id: 2 }] };
  assert.deepEqual(findDeleted(before, after), [
    { collection: "tunes", item: { id: 1 } },
    { collection: "sets", item: { name: "Soir", t: 5 } },
  ]);
  assert.deepEqual(findDeleted(before, before), []);
});

test("garde 30 jours, et annonce les jours restants", () => {
  const now = 100 * DAY_MS;
  const old = { at: now - 30 * DAY_MS };
  const recent = { at: now - 2.5 * DAY_MS };
  assert.deepEqual(keepRecent([old, recent], now), [recent]);
  assert.equal(daysLeft(recent, now), 28);
  assert.equal(daysLeft(old, now), 1);
});

test("restaurer deux fois ne crée pas de doublon", () => {
  const list = [{ id: 1 }];
  putBack(list, { id: 2 });
  putBack(list, { id: 2 });
  assert.deepEqual(list, [{ id: 1 }, { id: 2 }]);
});

test("ne montre plus ce qui est revenu dans le catalogue", () => {
  const now = 100 * DAY_MS;
  const entry = (id) => ({ k: "tunes", at: now, it: { id } });
  const catalogue = { tunes: [{ id: 1 }], sets: [{ id: 2 }] };
  assert.deepEqual(listMissing([entry(1), entry(2)], catalogue, now), [entry(2)]);
});
