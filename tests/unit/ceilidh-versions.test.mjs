/** Version d'un morceau de céilí : rythme, préférée, figures qui suivent. Partitions inventées. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import { followVersion, isVersionOn } from "../../src/js/features/ceilidh/model/versions.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import { preferVersion } from "../../src/js/shared/music/versions.js";

test("un air d'un autre rythme n'est pas une version", () => {
  assert.equal(isVersionOn("slide", { rhythm: "jig" }), false);
  assert.equal(isVersionOn("slide", { abc: "X:1\nR:jig\nK:A\nABc" }), false);
  assert.equal(isVersionOn("slide", { rhythm: "slide" }), true);
  assert.equal(isVersionOn("single reel", { rhythm: "reel" }), true);
  assert.equal(isVersionOn("reel", { rhythm: "single reel" }), true);
  assert.equal(isVersionOn("polka", { abc: "X:1\nK:A\nABc" }), true);
});

test("la version choisie devient la préférée, l'ancienne est gardée", () => {
  const tune = { id: 1, abc: "X:1\nK:D\nABc|", key: "D", bars: 32, parts: 2 };
  preferVersion(tune, { abc: "X:1\nK:G\nGBd|", key: "G", bars: 48, parts: 3 }, "Ana");
  assert.deepEqual([tune.key, tune.bars, tune.alts.length, tune.alts[0].key], ["G", 48, 1, "D"]);
  preferVersion(tune, { abc: "X:5\nK:D\nA B c|", key: "D" });
  assert.deepEqual([tune.key, tune.bars, tune.alts.length, tune.alts[0].key], ["D", 32, 1, "G"]);
  preferVersion(tune, { abc: "X:5\nK:D\nA B c|", key: "D" });
  assert.equal(tune.alts.length, 1);
});

test("les figures suivent la nouvelle durée, sans garder des parties qui n'existent plus", () => {
  const tune = { id: 7, abc: "", bars: 48, parts: 3 };
  app.findTune = (id) => (String(id) === "7" ? tune : undefined);
  const item = { id: "7", k: 3, m: 32 };
  const sameSize = { id: "7", k: 2, m: 16, p: [[], [1]], b: -8 };
  const other = { id: "7", k: 2, p: [[], [3]], b: -8 };
  const figs = [{ r: "reel", bars: 96, items: [item, sameSize, other] }];
  getCatalogue().kelly = [{ id: 1, name: "Essai", sets: [{ name: "A", figs }] }];
  followVersion(item, { id: 7, abc: "", bars: 32, parts: 3 });
  assert.equal(item.m, undefined);
  assert.deepEqual(sameSize.p, [[], [1]]);
  assert.equal(other.p, undefined);
  assert.equal(other.b, -8);
});
