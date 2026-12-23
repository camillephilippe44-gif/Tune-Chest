/** Versions d'un morceau (src/js/shared/music/versions.js, src/js/features/versions/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  getShownAbc,
  getShownIndex,
  showVersion,
} from "../../src/js/features/versions/shown-version.js";
import { addVersion } from "../../src/js/shared/music/versions.js";

const createTune = () => ({ id: 1, key: "D", abc: "X:1\nT:Kesh\nK:D\nABc d|" });

test("une version aux mêmes notes n'est pas ajoutée deux fois", () => {
  const tune = createTune();
  assert.equal(addVersion(tune, { abc: "X:9\nT:Autre titre\nK:D\nA B cd |" }), false);
  assert.equal(addVersion(tune, { abc: "" }), false);
  assert.equal(addVersion(tune, { abc: "K:G\nGAB|", key: "G" }, "Ana"), true);
  assert.equal(addVersion(tune, { abc: "K:G\nG A B|" }), false);
  const [version] = tune.alts;
  assert.deepEqual(
    { key: version.key, lbl: version.lbl, from: version.from, fa: version.fa },
    { key: "G", lbl: "Version de Ana", from: "Ana", fa: "GAB|" },
  );
});

test("un morceau sans partition prend celle qu'il reçoit", () => {
  const tune = { id: 2, key: "?", parts: 2 };
  assert.equal(addVersion(tune, { abc: "K:G\nGAB|", key: "G" }), true);
  assert.deepEqual(tune, { id: 2, key: "G", parts: 2, abc: "K:G\nGAB|", bars: undefined });
});

test("version affichée : la préférée, puis celle que l'on choisit", () => {
  const tune = { ...createTune(), alts: [{ abc: "autre" }] };
  assert.equal(getShownAbc(tune), tune.abc);
  showVersion(1, 1);
  assert.equal(getShownIndex("1"), 1);
  assert.equal(getShownAbc(tune), "autre");
  tune.alts = [];
  assert.equal(getShownAbc(tune), tune.abc);
});
