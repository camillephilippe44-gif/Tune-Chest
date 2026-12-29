/** « Copier chez moi » : groupes à cocher, doublons, et ce qu'on ne copie pas. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  countWithoutScore,
  createOwnedFinder,
  listGroups,
  pickSongs,
  pickTunes,
} from "../../src/js/features/band/copy-home/choices.js";

const band = {
  rt: [
    { id: "g1", title: "Kesh, The", key: "G maj", rhythm: "jig", abc: "K:G", by: "Bob", lvl: 3 },
    { id: "g2", title: "Seul", key: "D maj", rhythm: "reel", abc: "K:D\nABc" },
    { id: "g3", title: "Muet", key: "D maj", rhythm: "reel" },
  ],
  zs: [
    {
      id: "z1",
      name: "Premier",
      it: [
        { id: "a", tid: "g1" },
        { id: "b", ti: "Furi", key: "F#m" },
        { id: "d", tid: "g3" },
      ],
    },
    { id: "z2", name: "Second", it: [{ id: "c", tid: "g1" }] },
    { id: "z3", name: "Vide", it: [] },
  ],
  songs: [{ id: "s1", title: "Chanson", lead: "Bob", ltx: "la" }],
};
const groups = listGroups(band);

test("range les morceaux par set, puis le reste, puis les chansons", () => {
  assert.deepEqual(
    groups.map(({ name, entries }) => [name, entries.map(({ title }) => title)]),
    [
      ["Premier", ["Kesh, The"]],
      ["Second", ["Kesh, The"]],
      ["Autres morceaux", ["Seul"]],
      ["Chansons", ["Chanson"]],
    ],
  );
});

test("copie une seule fois un morceau de deux sets, sans les notes d'un autre", () => {
  const entries = groups.flatMap((group) => group.entries);
  const tunes = pickTunes(entries);
  assert.deepEqual(
    tunes.map(({ title }) => title),
    ["Kesh, The", "Seul"],
  );
  assert.equal(tunes[0].by, undefined);
  assert.equal(tunes[0].lvl, undefined);
  assert.deepEqual(pickSongs(entries), [{ id: "s1", title: "Chanson", ltx: "la" }]);
});

test("compte les titres sans partition, qui ne sont pas proposés", () => {
  assert.equal(countWithoutScore(band), 2);
});

test("dit si j'ai déjà un morceau, et ce qui change", () => {
  const find = createOwnedFinder([
    { title: "The Kesh", key: "A maj", abc: "K:A\nABc", alts: [{ key: "D maj", abc: "K:D\nDEF" }] },
    { title: "Nap", key: "A maj", abc: "K:A\nABc" },
    { title: "Titre seul", key: "G maj" },
  ]);
  const kesh = { title: "Kesh, The" };
  assert.equal(find({ title: "Autre", key: "G", abc: "GAB" }), null);
  assert.deepEqual(find({ ...kesh, key: "D maj", abc: "X:9\nK:D\nD E F" }), { kind: "same" });
  assert.deepEqual(find({ ...kesh, key: "D maj", abc: "DED" }), { kind: "version" });
  assert.deepEqual(find({ ...kesh, key: "G maj", abc: "GAB" }), { kind: "key", keys: ["A", "D"] });
  // Mêmes altérations : seul le nom de la tonalité a été corrigé.
  assert.deepEqual(find({ title: "Nap", key: "F# min", abc: "FFF" }), { kind: "version" });
  assert.deepEqual(find({ title: "Nap", key: "?", abc: "FFF" }), { kind: "version" });
  assert.deepEqual(find({ title: "Titre seul", key: "G maj", abc: "GAB" }), { kind: "no-score" });
});
