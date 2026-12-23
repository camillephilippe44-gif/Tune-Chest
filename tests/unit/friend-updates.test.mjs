/** Versions importées que les amis ont modifiées (src/js/features/friend-updates/). */
import assert from "node:assert/strict";
import test from "node:test";
import { FAVORITE, findUpdates } from "../../src/js/features/friend-updates/find-updates.js";
import { normalizeAbc } from "../../src/js/shared/music/abc-text.js";
import { makeFavorite } from "../../src/js/shared/music/versions.js";

globalThis.norm = (title) => String(title).toLowerCase();

const score = (notes) => `X:1\nT:Kesh\nK:G\n${notes}|`;
const byAna = (...notes) =>
  new Map([["Ana", notes.map((text) => ({ title: "KESH", abc: score(text), key: "G" }))]]);
const createTune = (extra) => ({
  title: "Kesh",
  abc: score("GAB"),
  from: "Ana (session)",
  ...extra,
});
const summarize = (updates) => updates.map(({ slot, friend, abc }) => ({ slot, friend, abc }));

test("la version d'un ami a changé depuis l'import", () => {
  const found = findUpdates(createTune({ fa: normalizeAbc(score("GAB")) }), byAna("GAd"));
  assert.deepEqual(summarize(found), [{ slot: FAVORITE, friend: "Ana", abc: score("GAd") }]);
});

test("rien à signaler si elle est la même, refusée, ou changée ici seulement", () => {
  assert.deepEqual(findUpdates(createTune(), byAna("GAB", "GAd")), []);
  assert.deepEqual(findUpdates(createTune({ fs: normalizeAbc(score("GAd")) }), byAna("GAd")), []);
  assert.deepEqual(findUpdates(createTune({ fa: normalizeAbc(score("GAd")) }), byAna("GAd")), []);
  assert.deepEqual(findUpdates(createTune({ from: "" }), byAna("GAd")), []);
});

test("les versions ajoutées à côté de la sienne sont suivies aussi", () => {
  const tune = createTune({ from: "", alts: [{ lbl: "Version de Ana", abc: score("Bcd") }] });
  assert.deepEqual(summarize(findUpdates(tune, byAna("Bce"))), [
    { slot: 0, friend: "Ana", abc: score("Bce") },
  ]);
});

test("changer de version préférée échange les deux", () => {
  const tune = { abc: "a", key: "G", vlbl: "Lente", alts: [{ abc: "b", lbl: "Ma version" }] };
  makeFavorite(tune, 1);
  assert.equal(tune.abc, "b");
  assert.equal(tune.key, "G");
  assert.equal("vlbl" in tune, false);
  assert.equal(tune.alts[0].abc, "a");
  assert.equal(tune.alts[0].lbl, "Lente");
  makeFavorite(tune, 5);
  assert.equal(tune.abc, "b");
});
