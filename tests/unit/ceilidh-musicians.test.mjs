/** Céilí : musiciens d'un groupe et comptes de son partage réunis. Noms inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  joinAccounts,
  readMusicians,
  writeMusician,
} from "../../src/js/features/ceilidh/model/musicians.js";

const ANA = { userId: "u1", pseudo: "ana44", firstName: "Ana" };
const ZOE = { userId: "u2", pseudo: "zoe", firstName: "Zoé", status: "invited" };

test("un groupe nommé d'après ses musiciens les donne au départ", () => {
  const names = (name) => readMusicians({ name, holder: null }).map(({ id }) => id);
  assert.deepEqual(names("Ana, Bob et Zoé"), ["Ana", "Bob", "Zoé"]);
  assert.deepEqual(names("Les Mouettes"), []);
  assert.deepEqual(readMusicians({ name: "Ana, Bob", holder: { mus: [] } }), []);
});

test("un compte retrouve le prénom écrit à la main, sans doublon", () => {
  const musicians = [{ id: "Ana" }, { id: "Bob" }];
  const entries = joinAccounts(musicians, [ANA, ZOE]);
  assert.deepEqual(
    entries.map(({ musician, account }) => [musician?.id, account?.pseudo]),
    [
      ["Ana", "ana44"],
      ["Bob", undefined],
      [undefined, "zoe"],
    ],
  );
});

test("les choix sont gardés avec le compte ; un choix vide s'efface", () => {
  const musicians = [{ id: "Ana", ro: "m" }, { id: "Bob" }];
  // La synchro a remplacé la liste : ce n'est plus le même objet.
  const entry = { musician: { id: "Ana" }, account: ANA };
  const changed = writeMusician(musicians, entry, { ins: "violon", ro: "" });
  assert.deepEqual(changed, [{ id: "Ana", ins: "violon", uid: "u1" }, { id: "Bob" }]);
  const added = writeMusician(changed, { account: ZOE }, { ro: "a" });
  assert.deepEqual(added[2], { id: "zoe", uid: "u2", ro: "a" });
  assert.deepEqual(writeMusician([], { account: null }, { id: "Lou" }), [{ id: "Lou" }]);
  assert.equal(joinAccounts(added, [ANA, ZOE]).length, 3);
});
