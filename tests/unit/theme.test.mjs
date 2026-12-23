/** Apparence claire ou sombre (js/shared/theme.js). */
import assert from "node:assert/strict";
import { test } from "node:test";

test("le choix est gardé et posé sur la page ; « auto » suit le téléphone", async () => {
  const stored = new Map();
  const root = { dataset: {} };
  const former = { localStorage: globalThis.localStorage, document: globalThis.document };
  const define = (name, value) =>
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  define("localStorage", {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  });
  define("document", { documentElement: root });
  const { applyTheme, getTheme, setTheme } = await import("../../src/js/shared/theme.js");

  assert.equal(getTheme(), "auto");
  setTheme("dark");
  assert.equal(root.dataset.theme, "dark");
  setTheme("auto");
  assert.equal("theme" in root.dataset, false);
  stored.set("tc_theme", "inconnu");
  applyTheme();
  assert.equal(getTheme(), "auto");
  for (const [name, value] of Object.entries(former)) define(name, value);
});
