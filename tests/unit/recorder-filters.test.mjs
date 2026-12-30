/** Filtres et ordre des enregistrements du dictaphone. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/js/features/recorder/screen/list-filters.js";

const now = new Date(2026, 11, 28, 12).getTime();
const at = (month, day) => new Date(2026, month - 1, day, 12).getTime();
const RECORDINGS = [
  { id: "a", name: "Mardi", t: at(12, 27), ctx: "session", where: "Port-Louis" },
  { id: "b", name: "Bal", t: at(12, 2), ctx: "concert", where: "port-louis ", who: "Zoé" },
  { id: "c", name: "Atelier", t: at(10, 5), links: [{ title: "The Butterfly", who: "Marie" }] },
];
const SCANS = {
  a: {
    items: [
      { lab: "s1", c: [{ k: "s1", title: "Cooley’s" }] },
      { lab: "?", c: [{ k: "s2", title: "Doute" }] },
    ],
  },
};
const find = (filters) =>
  RECORDINGS.filter((one) =>
    list.matchesFilters(one, { ...list.NO_FILTERS, ...filters }, { now, scan: SCANS[one.id] }),
  )
    .map(({ id }) => id)
    .join("");

test("filtres : contexte, lieu, date", () => {
  assert.equal(find({}), "abc");
  assert.equal(find({ context: "session" }), "a");
  assert.equal(find({ context: list.NONE }), "c");
  assert.equal(find({ place: "port-louis" }), "ab");
  assert.equal(find({ place: "port-louis", context: "concert" }), "b");
  assert.equal(find({ period: "7" }), "a");
  assert.equal(find({ period: "30" }), "ab");
  assert.equal(find({ period: "2026-10" }), "c");
});

test("son présent ici, ou sur un autre appareil", () => {
  const here = { id: "a", t: now, blob: {} };
  const elsewhere = { id: "b", t: now, hs: ["band"] };
  const isShown = (one, device) =>
    list.matchesFilters(one, { ...list.NO_FILTERS, device }, { now });
  assert.deepEqual([isShown(here, list.HERE), isShown(elsewhere, list.HERE)], [true, false]);
  assert.deepEqual([isShown(here, "band"), isShown(elsewhere, "band")], [false, true]);
});

test("recherche : morceau validé ou reconnu, musicien, lieu, sans accents", () => {
  assert.equal(find({ text: "butterfly" }), "c");
  assert.equal(find({ text: "cooley" }), "a");
  assert.equal(find({ text: "doute" }), "");
  assert.equal(find({ text: "zoe" }), "b");
  assert.equal(find({ text: "marie" }), "c");
  assert.equal(find({ text: "bal port" }), "b");
});

test("ordre, et choix proposés sans doublon", () => {
  const sort = (order) =>
    list
      .sortRecordings(RECORDINGS, order)
      .map(({ id }) => id)
      .join("");
  assert.deepEqual(["recent", "oldest", "name", "place"].map(sort), ["abc", "cba", "cba", "abc"]);
  const { contexts, places, months } = list.listChoices(RECORDINGS);
  assert.deepEqual(contexts, ["session", "concert"]);
  assert.deepEqual(places, [{ value: "port-louis", label: "Port-Louis" }]);
  assert.deepEqual(months, ["2026-12", "2026-10"]);
});
