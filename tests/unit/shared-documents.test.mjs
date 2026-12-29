/** Travail à plusieurs : sortes de partages, morceaux joints, recherche d'un musicien. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  agree,
  describeInvitationKind,
  getInvitationKind,
  getKind,
  getServerTitle,
} from "../../src/js/features/shared-documents/kinds.js";
import {
  filterMusicians,
  allowAccents,
  splitQuery,
} from "../../src/js/features/shared-documents/musician-search.js";
import { canInvite, canRemove, findRole } from "../../src/js/features/shared-documents/roles.js";
import { readContent, writeContent } from "../../src/js/features/shared-documents/content.js";
import { detach, hasJoined } from "../../src/js/bridges/sharing.js";
import { fillPool, findInPools } from "../../src/js/features/shared-documents/pool.js";

test("sortes de partages", () => {
  assert.equal(getKind({ items: [] }), "setlist");
  assert.equal(getKind({ sets: [] }), "kelly");
  assert.equal(getKind({ band: 1 }), "band");
  assert.equal(getKind({ cours: 1 }), "cours");
  assert.equal(getServerTitle({ band: 1, name: "Trio" }), "👥 Groupe · Trio");
  assert.equal(getServerTitle({ items: [], name: "Live" }), "Live");
  assert.equal(agree({ items: [] }, "partagé"), "partagée");
  assert.equal(agree({ band: 1 }, "partagé"), "partagé");
});

test("invitation : un groupe rangé avec les céilí par un ancien serveur est reconnu", () => {
  const invitation = (kind, title) => ({ shared_docs: { kind, title } });
  assert.equal(getInvitationKind(invitation("kelly", "👥 Groupe · Trio")), "band");
  assert.equal(getInvitationKind(invitation("kelly", "Bal")), "kelly");
  assert.equal(getInvitationKind({}), "setlist");
  assert.equal(describeInvitationKind(invitation("cours", "x")), "cette fiche de cours");
});

const catalog = {
  findTune: (id) => (id === 9 ? undefined : { id: String(id), from: "catalogue" }),
  findSet: () => ({ uid: "s1", ids: ["3", "4"] }),
  findSong: (id) => ({ id }),
};

test("setlist : les morceaux joints suivent son contenu, sans toucher à ceux déjà joints", () => {
  const setlist = {
    items: [
      { k: "m", tid: 1 },
      { k: "m", tid: 9 },
      { k: "s", u: "s1" },
      { k: "c", sid: "c1" },
    ],
    pool: { t: { 1: { id: "1", from: "partage" }, 7: { id: "7" } } },
  };
  fillPool(setlist, catalog);
  assert.deepEqual(Object.keys(setlist.pool.t), ["1", "3", "4"]);
  assert.equal(setlist.pool.t[1].from, "partage");
  assert.deepEqual(setlist.pool.c, { c1: { id: "c1" } });
  assert.ok(setlist.items.every(({ uid }) => uid));
  assert.equal(findInPools([{}, setlist], "t", 3).id, "3");
  assert.equal(findInPools([setlist], "t", 7), null);
});

test("programme de céilí : les morceaux de chaque figure", () => {
  const program = { sets: [{ figs: [{ items: [{ id: 5 }, null, {}] }, {}] }] };
  fillPool(program, catalog);
  assert.deepEqual(Object.keys(program.pool.t), ["5"]);
  assert.ok(program.sets[0].uid && program.sets[0].figs[1].uid);
});

test("un groupe garde lui-même ses morceaux", () => {
  const band = { band: 1, name: "Trio" };
  fillPool(band, catalog);
  assert.equal(band.pool, undefined);
});

test("recherche d'un musicien, dans l'ordre que l'on veut et sans accents", () => {
  assert.deepEqual(splitQuery("Marie (D*)"), ["Marie", "D"]);
  const musicians = [
    { user_id: "1", pseudo: "mimi", prenom: "Marie", nom: "Dupré" },
    { user_id: "2", pseudo: "mado", prenom: "Marie", nom: "Durand" },
    { user_id: "3", pseudo: "" },
  ];
  const find = (query) =>
    filterMusicians(musicians, splitQuery(query), [{ user_id: "2" }]).map(({ pseudo }) => pseudo);
  assert.deepEqual(find("dupre marie"), ["mimi"]);
  assert.deepEqual(find("durand"), []);
});

test("rôles : un administrateur invite et retire les simples membres, jamais le créateur", () => {
  const members = [
    { user_id: "t", role: "owner" },
    { user_id: "k", role: "admin" },
    { user_id: "b", role: "member" },
  ];
  assert.deepEqual(
    ["t", "k", "b", "x"].map((id) => canInvite(findRole(members, id))),
    [true, true, false, false],
  );
  assert.deepEqual([canRemove("owner", "admin"), canRemove("owner", "owner")], [true, false]);
  assert.deepEqual([canRemove("admin", "member"), canRemove("admin", "admin")], [true, false]);
  assert.equal(canRemove("member", "member"), false);
});

test("chercher un musicien ne tient pas compte des accents", () => {
  assert.equal(allowAccents("Benoit"), "b____t");
  assert.equal(allowAccents("Benoît"), "b____t");
  const musicians = [
    { user_id: "1", pseudo: "Benoît" },
    { user_id: "2", pseudo: "Benoit" },
    { user_id: "3", pseudo: "Bernat" },
  ];
  for (const typed of ["benoit", "Benoît"]) {
    const found = filterMusicians(musicians, splitQuery(typed), []);
    assert.deepEqual(
      found.map(({ user_id: userId }) => userId),
      ["1", "2"],
    );
  }
});

test("rejoint sur invitation : vrai aussi pour la copie gardée après un départ", () => {
  const joined = { band: 1, sh: { id: "a", own: false }, shb: {} };
  const created = { band: 1, sh: { id: "b", own: true }, shb: {} };
  assert.ok(hasJoined(joined));
  assert.ok(!hasJoined(created) && !hasJoined({ band: 1 }));
  detach(joined);
  detach(created);
  assert.deepEqual(joined, { band: 1, jn: 1 });
  assert.deepEqual(created, { band: 1 });
});

test("« rejoint » reste sur mon appareil, sans partir vers les autres membres", () => {
  const band = { band: 1, name: "Trio", jn: 1, sh: { id: "a", own: true } };
  assert.ok(!("jn" in readContent(band)));
  writeContent(band, { band: 1, name: "Quartet" });
  assert.equal(band.jn, 1);
  assert.equal(band.name, "Quartet");
});
