/** D'où vient une version (src/js/shared/version-source/). */
import "./setup.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { toTune } from "../../src/js/features/import/tunes.js";
import { addVersion, makeFavorite } from "../../src/js/shared/music/versions.js";
import { cleanSource, describeSource } from "../../src/js/shared/version-source/version-source.js";

const DISC = { k: "d", a: "Trio inventé", t: "Album inventé", n: "3" };

test("une source garde ses champs utiles, sans l'essentiel elle est refusée", () => {
  assert.deepEqual(cleanSource({ ...DISC, u: "https://a.fr", w: "x", i: " partie B " }), {
    ...DISC,
    i: "partie B",
  });
  assert.equal(cleanSource({ k: "d", n: "3" }), undefined);
  assert.equal(cleanSource({ k: "m", w: "  " }), undefined);
  assert.equal(cleanSource({ k: "constructor" }), undefined);
  assert.equal(cleanSource(undefined), undefined);
  assert.deepEqual(cleanSource({ k: "o" }), { k: "o" });
});

test("un lien reçu d'un autre musicien ne peut pas lancer de code", () => {
  assert.equal(cleanSource({ k: "v", u: "javascript:alert(1)" }), undefined);
  assert.equal(toTune({ title: "Un", vs: { k: "v", u: "javascript:alert(1)" } }).vs, undefined);
});

test("une source s'écrit en clair", () => {
  assert.equal(describeSource(DISC).name, "Trio inventé – Album inventé");
  assert.equal(describeSource({ k: "d", t: "Album" }).name, "Album");
  const video = { k: "v", u: "https://youtu.be/abcdefghijk" };
  assert.equal(describeSource(video).name, "YouTube");
  assert.equal(describeSource(video, "Ma chaîne").name, "Ma chaîne");
  assert.equal(describeSource({ ...video, w: "Un duo" }, "Ma chaîne").name, "Un duo");
});

test("la source suit ses notes quand on change de version préférée", () => {
  const tune = { title: "Un", abc: "X:1\nK:D\nDEFG|", vs: DISC };
  addVersion(tune, { abc: "X:1\nK:D\nGFED|", vs: { k: "m", w: "Anna" } }, "Anna");
  makeFavorite(tune, 1);
  assert.equal(tune.vs.w, "Anna");
  assert.deepEqual(tune.alts[0].vs, DISC);
  addVersion(tune, { abc: "X:1\nK:D\nAAAA|" });
  makeFavorite(tune, 2);
  assert.equal(tune.vs, undefined);
});
