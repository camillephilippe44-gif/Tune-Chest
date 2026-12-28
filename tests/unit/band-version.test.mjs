/** Version d'un morceau jouée par le groupe (src/js/shared/tune-panel/band-version.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  isSameVersion,
  restoreOldVersion,
  useVersionOf,
} from "../../src/js/shared/tune-panel/band-version.js";

const create = () => ({ id: "gt1", title: "Tam Lin", by: "Tom", abc: "X:1\nK:Dm\nABc", key: "Dm" });
const MINE = {
  id: "7",
  title: "Tamlin",
  abc: "X:4\nK:Am\nabc",
  key: "Am",
  parts: 2,
  notes: "à moi",
};

test("ma version remplace celle du groupe, sans rien emporter d'autre", () => {
  const tune = create();
  useVersionOf(tune, MINE);
  const { old, ...rest } = tune;
  const { abc, key, parts } = MINE;
  assert.deepEqual(rest, { id: "gt1", title: "Tam Lin", by: "Tom", abc, key, parts });
  assert.deepEqual(old, { abc: create().abc, key: "Dm" });
});

test("la version d'avant se reprend, et on peut revenir à la nouvelle", () => {
  const tune = create();
  useVersionOf(tune, MINE);
  restoreOldVersion(tune);
  assert.equal(tune.abc, create().abc);
  assert.equal(tune.parts, undefined);
  restoreOldVersion(tune);
  assert.equal(tune.abc, MINE.abc);
});

test("sans version d'avant, rien ne change", () => {
  const tune = create();
  restoreOldVersion(tune);
  assert.deepEqual(tune, create());
});

test("mêmes notes : même version, quel que soit le numéro", () => {
  assert.ok(isSameVersion({ abc: "X:1\nK:D\nABc" }, { abc: "X:9\nK:D\nAB c" }));
  assert.ok(!isSameVersion(create(), MINE));
});
