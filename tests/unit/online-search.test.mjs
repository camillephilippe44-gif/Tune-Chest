/** Recherche en ligne sur The Session (src/js/features/databases/search/online.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { sortFound, toRecord } from "../../src/js/features/databases/search/online.js";

test("le titre exact passe devant, et les réponses sans rapport disparaissent", () => {
  const tunes = [
    { id: 1, name: "The May Morning Dew", type: "waltz" },
    { id: 2, name: "The Morning Dew", type: "reel" },
    { id: 3, name: "Another Tune", type: "jig" },
  ];
  assert.deepEqual(
    sortFound(tunes, "morning dew").map(({ tid }) => tid),
    [2, 1],
  );
});

test("un morceau du site devient une fiche, avec ses autres versions", () => {
  const record = toRecord({
    id: 9,
    name: "Essai",
    type: "jig",
    tunebooks: 12,
    settings: [
      { id: 20, key: "Gmajor", abc: "G3 B3|" },
      { id: 10, key: "Dmajor", abc: "D3 F3|" },
    ],
  });
  assert.equal(record.tid, 9);
  assert.equal(record.tb, 12);
  assert.match(record.abc, /M:6\/8[\s\S]*K:Dmajor\nD3 F3/);
  assert.equal(record.alts.length, 1);
});

test("en ligne aussi, deux airs du même nom sont proposés", () => {
  const tunes = [1, 2].map((id) => ({ id, name: "Essai", type: "reel" }));
  assert.equal(sortFound(tunes, "essai").length, 2);
});
