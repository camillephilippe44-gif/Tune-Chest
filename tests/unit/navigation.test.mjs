import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findSpace,
  findSubTabs,
  findTabName,
  findTitle,
  listBar,
  listMenu,
  listSubTabs,
} from "../../src/js/features/navigation/tabs.js";

const ids = (tabs) => tabs.map(([id]) => id);
const bar = (options) =>
  listBar({ space: "s", isTester: false, tab: "cat", isMenuOpen: false, ...options });
const selected = (options) => bar(options).find(({ isSelected }) => isSelected).id;

test("chaque onglet appartient à un espace, ou à tous", () => {
  assert.equal(findSpace("bda", "s"), "b");
  assert.equal(findSpace("crs", "s"), "e");
  assert.equal(findSpace("cat", "b"), null);
  assert.equal(findSpace("songs", "s"), "s");
  assert.equal(findSpace("songs", "e"), "b");
});

test("sous-onglets : une session ouverte reste dans « Sessions / concerts »", () => {
  assert.equal(findSubTabs("met"), "tools");
  assert.equal(findSubTabs("ses"), "comm");
  assert.equal(findSubTabs("rec"), "add");
  assert.equal(findSubTabs("cat"), null);
});

test("ni Aléatoire ni sessions hors de l'espace Session", () => {
  assert.deepEqual(ids(listSubTabs("tools", "s")), ["rnd", "met", "tun", "dic"]);
  assert.deepEqual(ids(listSubTabs("tools", "b")), ["met", "tun", "dic"]);
  assert.deepEqual(ids(listSubTabs("comm", "e")), ["mus", "inb"]);
});

test("Live et Céilí sont réservés aux testeurs", () => {
  const bandTabs = (isTester) => ids(listMenu("b", isTester)[0].tabs);
  assert.ok(bandTabs(true).includes("live"));
  assert.ok(!bandTabs(false).includes("live"));
  assert.ok(!bandTabs(false).includes("kelly"));
  assert.ok(!bar({ space: "b" }).some(({ id }) => id === "live"));
});

test("un seul bouton de la barre est marqué", () => {
  assert.equal(selected({ tab: "cat" }), "cat");
  assert.equal(selected({ tab: "met" }), "tools");
  assert.equal(selected({ tab: "dic" }), "dic");
  assert.equal(selected({ tab: "songs" }), "songs");
  assert.equal(selected({ tab: "newset" }), "add");
  assert.equal(selected({ tab: "grid" }), "more");
  assert.equal(selected({ tab: "cat", isMenuOpen: true }), "more");
  assert.equal(selected({ space: "b", tab: "setlist" }), "bds");
  assert.equal(selected({ space: "b", tab: "met" }), "more");
});

test("titres : vides pour les écrans qui ont le leur", () => {
  assert.equal(findTitle("cat"), "🎶 Mes morceaux");
  assert.equal(findTitle("sets"), "");
  assert.equal(findTitle("met"), "");
  assert.equal(findTitle("bda"), "");
  assert.equal(findTabName("bda"), "📅 Agenda");
  assert.equal(findTabName("inconnu"), undefined);
});
