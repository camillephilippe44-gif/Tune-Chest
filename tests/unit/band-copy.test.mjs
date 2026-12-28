/** « Copier chez moi » : groupes à cocher, doublons, et ce qu'on ne copie pas. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  createOwnedFinder,
  listGroups,
  pickSongs,
  pickTunes,
} from "../../src/js/features/band/copy-home/choices.js";

const band = {
  rt: [
    { id: "g1", title: "Kesh, The", key: "G maj", rhythm: "jig", abc: "K:G", by: "Bob", lvl: 3 },
    { id: "g2", title: "Seul", key: "D maj", rhythm: "reel", abc: "K:D" },
  ],
  zs: [
    {
      id: "z1",
      name: "Premier",
      it: [
        { id: "a", tid: "g1" },
        { id: "b", ti: "Furi", key: "F#m" },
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
      ["Premier", ["Kesh, The", "Furi"]],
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
    ["Kesh, The", "Furi", "Seul"],
  );
  assert.equal(tunes[0].by, undefined);
  assert.equal(tunes[0].lvl, undefined);
  assert.equal(tunes[1].key, "F#m");
  assert.deepEqual(pickSongs(entries), [{ id: "s1", title: "Chanson", ltx: "la" }]);
});

test("reconnaît un morceau déjà chez soi, seulement dans la même tonalité", () => {
  const isOwned = createOwnedFinder([
    { title: "Furi", key: "E min", alts: [{ key: "F# min" }] },
    { title: "The Kesh", key: "A maj" },
  ]);
  assert.equal(isOwned({ title: "Furi", key: "F#m" }), true);
  assert.equal(isOwned({ title: "Kesh, The", key: "G maj" }), false);
});
