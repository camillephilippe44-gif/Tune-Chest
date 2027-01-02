/** Titres des programmes de céilí que l'on n'a pas, et air proposé. Morceaux inventés. */
import "./setup.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { simplifyKey } from "../../src/js/core/tunes/simplify-key.js";
import * as missing from "../../src/js/features/ceilidh/model/missing-tunes.js";

const program = (...figs) => ({ sets: [{ figs }] });
const fig = (r, ...items) => ({ r, items });
const findTune = (id) => id === "1" && { id: "1" };

test("le programme récent d'abord, puis les plus joués ; un titre sur deux rythmes, deux lignes", () => {
  const old = program(
    fig(
      "reel",
      { t: "Bravo" },
      { t: "The Bravo", key: "D" },
      { id: "1" },
      { id: "1", t: "Possédé" },
    ),
    fig("polka", { t: "Bravo" }),
    fig("jig", { t: "Delta" }),
    fig("slide", { t: "Delta" }),
  );
  const recent = program(fig("reel", { t: "Alpha", key: "G" }));
  const lines = missing.listMissing([old, recent, { sets: [] }], findTune);
  assert.deepEqual(
    lines.map(({ title, rhythm, items }) => [title, rhythm, items.length]),
    [
      ["Alpha", "reel", 1],
      ["Bravo", "reel", 2],
      ["Delta", "jig", 2],
      ["Bravo", "polka", 1],
    ],
  );
  assert.equal(lines[1].key, "D");
});

test("tonalités écrites de plusieurs façons, titre sans son numéro", () => {
  const same = { "A dor": "ador", Ador: "ador", "Emin/G": "emin", Em: "emin", "D maj": "dmaj" };
  for (const [key, simple] of Object.entries(same)) assert.equal(simplifyKey(key), simple);
  assert.equal(simplifyKey("D mix"), simplifyKey("Dmix"));
  assert.equal(simplifyKey("F#m"), simplifyKey("F# min"));
  assert.equal(simplifyKey(""), "");
  assert.equal(missing.getSearchTitle("Christy n°2"), "Christy");
  assert.equal(missing.getSearchTitle("Martin #1"), "Martin");
});

test("airs du bon rythme, dans la tonalité jouée ; tous si aucun n'a ce rythme", () => {
  const jig = { rhythm: "jig", key: "G maj", abc: "a", alts: [{ key: "D maj", abc: "b" }] };
  const reel = { rhythm: "reel", key: "G maj", abc: "c" };
  const [first, ...others] = missing.rankCandidates([reel, jig], { rhythm: "slide", key: "D" });
  assert.equal(first.abc, "b");
  assert.deepEqual(first.alts, [{ abc: "a", key: "G maj" }]);
  assert.equal(others.length, 0);
  assert.equal(missing.rankCandidates([reel, jig], { rhythm: "fling", key: "" }).length, 0);
});

test("le morceau prend sa place : tours et remarques gardés, autre tonalité notée", () => {
  const items = [
    { t: "Alpha", key: "G", k: 3, m: 32, n: "vite" },
    { t: "Alpha", key: "D", k: 2, m: 24 },
  ];
  missing.linkItems(items, { id: 7, key: "G maj", bars: 32 });
  assert.deepEqual(items, [
    { id: "7", k: 3, n: "vite" },
    { id: "7", k: 2, m: 24, n: "en D" },
  ]);
});
