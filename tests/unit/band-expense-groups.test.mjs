/** Frais regroupés par concert, musicien ou mois, et leurs filtres (features/band/accounts/). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const accounts = "../../src/js/features/band/accounts";
const { createLinkReader, groupExpenses, tabulate } = await import(`${accounts}/expense-groups.js`);
const { countFilters, filterExpenses, listPeriods, NO_FILTER } = await import(
  `${accounts}/expense-filters.js`
);

const band = {
  ev: [
    { id: "c1", ty: "c", d: "2026-08-09", lieu: "Lorient" },
    { id: "r1", ty: "r", d: "2026-07-01" },
  ],
};
const expenses = [
  { id: "1", w: "Zoé", d: "2026-08-10", k: "t", c: 1000, ev: "c1", to: { n: "Lorient" } },
  { id: "2", w: "Ana", d: "2026-08-09", k: "o", c: 500, ev: "c1", n: "Péage" },
  { id: "3", w: "Ana", d: "2026-08-02", k: "t", c: 700, to: { n: "Crac’h" } },
  { id: "4", w: "Zoé", d: "2026-08-02", k: "o", c: 300, n: "Repas" },
  { id: "5", w: "Ana", d: "2026-07-01", k: "t", c: 200, ev: "r1" },
  { id: "6", w: "Ana", d: "2026-06-01", k: "o", c: 900, th: "Site internet" },
  { id: "7", w: "Zoé", d: "2026-05-01", k: "o", c: 100, ev: "effacé", rp: "p1" },
];
const readLink = createLinkReader(band, expenses);
const filter = (changes) =>
  filterExpenses(expenses, { ...NO_FILTER, ...changes }, readLink).map(({ id }) => id);

test("les frais d'un concert sont ensemble, avec ce que chacun a payé", () => {
  const [concert] = groupExpenses(expenses, "e", readLink);
  assert.equal(concert.event.id, "c1");
  assert.equal(concert.total, 1500);
  assert.deepEqual(concert.shares, [
    { n: "Ana", c: 500 },
    { n: "Zoé", c: 1000 },
  ]);
});

test("sans lien : par jour s'il y a un trajet, sinon avec les autres frais", () => {
  const groups = groupExpenses(expenses, "e", readLink);
  const keys = groups.map(({ key, items }) => `${key} ${items.length}`);
  const expected = ["e:c1 2", "d:2026-08-02 2", "e:r1 1", "t:Site internet 1", "t: 1"];
  assert.deepEqual(keys, expected);
});

test("aucun frais ne se perd, quel que soit le regroupement", () => {
  for (const grouping of ["e", "w", "m"]) {
    const groups = groupExpenses(expenses, grouping, readLink);
    assert.equal(groups.flatMap(({ items }) => items).length, expenses.length);
  }
  const months = groupExpenses(expenses, "m", readLink).map(({ key }) => key);
  assert.deepEqual(months, ["m:2026-08", "m:2026-07", "m:2026-06", "m:2026-05"]);
});

test("filtres", () => {
  assert.deepEqual(filter({}), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(filter({ status: "settled" }), ["7"]);
  assert.equal(filter({ status: "all" }).length, 7);
  assert.deepEqual(filter({ who: "Zoé" }), ["1", "4"]);
  assert.deepEqual(filter({ link: "concert" }), ["1", "2"]);
  assert.deepEqual(filter({ link: "rehearsal" }), ["5"]);
  assert.deepEqual(filter({ link: "none" }), ["3", "4"]);
  assert.deepEqual(filter({ link: "theme" }), ["6"]);
  assert.deepEqual(filter({ kind: "t", period: "2026-08" }), ["1", "3"]);
  assert.deepEqual(filter({ text: "lorient PEAGE" }), ["2"]);
  assert.equal(countFilters({ ...NO_FILTER, who: "Ana", text: " " }), 1);
});

test("périodes proposées", () => {
  const months = ["2026-08", "2026-07", "2026-06", "2026-05"];
  assert.deepEqual(listPeriods(expenses), { years: ["2026"], months });
});

test("tableau : une colonne par musicien, totaux justes à droite et en bas", () => {
  const refund = { id: "8", w: "Zoé", d: "2026-08-09", k: "r", c: -250, ev: "c1" };
  const groups = groupExpenses([...expenses, refund], "e", readLink);
  const { rows, totals, total } = tabulate(groups, ["Ana", "Léo", "Zoé"]);
  assert.deepEqual(rows[0].amounts, [500, null, 750]);
  assert.equal(rows[0].total, 1250);
  assert.deepEqual(totals, [2300, 0, 1150]);
  assert.equal(total, 3450);
  const byMonth = tabulate(groupExpenses(expenses, "m", readLink), ["Ana", "Zoé"]);
  assert.equal(byMonth.total, 3700);
});
