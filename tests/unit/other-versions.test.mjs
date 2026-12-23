/** Versions et grilles des autres musiciens : recherche, doublons, ordre. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  listGridVersions,
  listVersions,
  removeDuplicates,
  sortItems,
} from "../../src/js/features/other-versions/find.js";

const CATALOGS = [
  {
    userId: "a",
    pseudo: "ana",
    name: "Ana Bee",
    tunes: [
      { title: "Kesh", abc: "GAG", grids: ["g1", "g2"] },
      { title: "Kesh", grids: [] },
      { title: "Autre", abc: "ccc", grids: ["g3"] },
    ],
  },
  {
    userId: "b",
    pseudo: "bob",
    name: "Bob",
    tunes: [{ title: "Kesh", abc: "GAG", grids: ["g1"] }],
  },
];
const isKesh = ({ title }) => title === "Kesh";

test("versions : seulement le bon morceau, et avec une partition", () => {
  const found = listVersions(CATALOGS, isKesh);
  assert.deepEqual(
    found.map(({ userId, tune }) => [userId, tune.abc]),
    [
      ["a", "GAG"],
      ["b", "GAG"],
    ],
  );
});

test("grilles : chacune a son numéro", () => {
  const found = listGridVersions(CATALOGS, isKesh, ({ grids }) => grids);
  assert.deepEqual(
    found.map(({ name, grid, number }) => [name, grid, number]),
    [
      ["Ana Bee", "g1", 1],
      ["Ana Bee", "g2", 2],
      ["Bob", "g1", 1],
    ],
  );
});

test("doublons : le premier est gardé", () => {
  const found = listVersions(CATALOGS, isKesh);
  const unique = removeDuplicates(found, ({ tune }) => tune.abc);
  assert.deepEqual(
    unique.map(({ userId }) => userId),
    ["a"],
  );
});

test("ordre : ce qu'on n'a pas, puis fait à la main, puis le nom", () => {
  const items = [
    { name: "Zoé", origin: "man" },
    { name: "Ana", origin: "auto" },
    { name: "Bob", origin: "man", owned: true },
    { name: "Eve", origin: "man" },
  ];
  const sorted = sortItems(items, {
    isOwned: ({ owned }) => Boolean(owned),
    getOrigin: ({ origin }) => origin,
  });
  assert.deepEqual(
    sorted.map(({ name }) => name),
    ["Eve", "Zoé", "Ana", "Bob"],
  );
});
