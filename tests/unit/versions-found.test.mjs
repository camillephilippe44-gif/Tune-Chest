/** Versions d'un morceau dans plusieurs sources (src/js/shared/tune-panel/version-choice/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  filterVersions,
  groupVersions,
  listTuneVersions,
} from "../../src/js/shared/tune-panel/version-choice/versions-found.js";

const found = [
  { source: "friends", name: "Ana", tune: { abc: "X:3\nK:G\nA B c", key: "G" } },
  { source: "session", name: "The Session 1", tune: { abc: "X:1\nK:G\nABc", key: "G" } },
  { source: "session", name: "The Session 2", tune: { abc: "X:1\nK:D\nDEF", key: "D" } },
];

test("deux partitions identiques n'en font qu'une, avec toutes ses sources", () => {
  const versions = groupVersions(found);
  assert.deepEqual(
    versions.map(({ origins }) => origins.map(({ name }) => name)),
    [["The Session 1", "Ana"], ["The Session 2"]],
  );
  assert.equal(filterVersions(versions, "all").length, 2);
  assert.equal(filterVersions(versions, "friends").length, 1);
  assert.equal(filterVersions(versions, "mine").length, 0);
});

test("les autres versions d'un morceau comptent aussi, pas les titres sans partition", () => {
  const tune = { title: "Kesh", abc: "", alts: [{ abc: "GAB", key: "G" }] };
  assert.deepEqual(listTuneVersions(tune, "mine", "Mes morceaux"), [
    { source: "mine", name: "Mes morceaux", tune: { abc: "GAB", key: "G" } },
  ]);
});
