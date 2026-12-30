/** Une grille par musicien sur un set du groupe (src/js/shared/member-sheets.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { copyData } from "../../src/js/shared/lists.js";
import {
  claimFirstSheet,
  dropSheet,
  findMine,
  GROUP,
  isAuthor,
  listSheets,
  pickSheet,
  SONG_FIELD,
  startCommonSheet,
  startSheet,
} from "../../src/js/shared/member-sheets.js";
import { mergeChanges } from "../../src/js/shared/merge.js";

const write = (text) => ({ e: [{ id: text, k: "n", tx: text }] });
const listOwners = (set) => listSheets(set).map(({ owner }) => owner);

test("celle du groupe d'abord ; une feuille vide ne compte pas", () => {
  const set = {
    g: write("commune"),
    gs: [
      { id: "u2", g: write("b") },
      { id: "u1", g: { e: [] } },
    ],
  };
  assert.deepEqual(listOwners(set), [GROUP, "u2"]);
  assert.deepEqual(listOwners({}), []);
});

test("on voit celle choisie, sinon la sienne, celle du groupe, puis la première", () => {
  const set = {
    g: write("commune"),
    gs: [
      { id: "u1", g: write("a") },
      { id: "u2", g: write("b") },
    ],
  };
  const pick = (options, from = set) => pickSheet(from, options)?.owner;
  assert.equal(pick({ wanted: "u2", me: "u1" }), "u2");
  assert.equal(pick({ me: "u1" }), "u1");
  assert.equal(pick({ wanted: "parti", me: "u3" }), GROUP);
  assert.equal(pick({ me: "u3" }, { gs: set.gs }), "u1");
  assert.equal(pick({ me: "u3" }, {}), undefined);
});

test("copier la grille d'un autre ne touche pas à la sienne", () => {
  const set = { gs: [{ id: "u1", by: "Tom", g: write("a") }] };
  startSheet(set, { owner: "u2", by: "Zoé" }, set.gs[0].g);
  set.gs[1].g.e[0].tx = "changé";
  assert.equal(set.gs[0].g.e[0].tx, "a");
  assert.deepEqual([isAuthor(set, "u1", "u2"), isAuthor(set, "u2", "u2")], [false, true]);
  dropSheet(set, "u1");
  dropSheet(set, "u2");
  assert.deepEqual(set, {});
});

test("deux musiciens écrivent en même temps : les deux grilles sont gardées", () => {
  const base = { id: "z", it: [] };
  const [here, there] = [copyData(base), copyData(base)];
  startSheet(here, { owner: "u1", by: "Tom" }, write("a"));
  startSheet(there, { owner: "u2", by: "Zoé" }, write("b"));
  const merged = mergeChanges(base, here, there);
  assert.deepEqual(listOwners(merged), ["u1", "u2"]);
  const later = copyData(merged);
  dropSheet(later, "u1");
  assert.deepEqual(listOwners(mergeChanges(merged, later, merged)), ["u2"]);
});

test("grille d'une chanson : la première garde son auteur, qui seul la change", () => {
  const song = { id: "c1" };
  startCommonSheet(song, SONG_FIELD, { id: "tom", by: "Tom" });
  song.zg.e.push({ id: "x", k: "s", m: [["Am"]] });
  assert.equal(startSheet(song, { owner: "moi", by: "Moi" }, song.zg, SONG_FIELD), "moi");
  song.gs[0].g.e[0].m[0] = ["Em"];
  assert.deepEqual(song.zg.e[0].m, [["Am"]]);
  assert.equal(pickSheet(song, { me: "moi", field: SONG_FIELD }).owner, "moi");
  assert.equal(pickSheet(song, { me: "zoe", field: SONG_FIELD }).by, "Tom");
  assert.deepEqual([isAuthor(song, GROUP, "tom"), isAuthor(song, GROUP, "moi")], [true, false]);
  dropSheet(song, "moi", SONG_FIELD);
  dropSheet(song, GROUP, SONG_FIELD);
  assert.deepEqual(song, { id: "c1" });
});

test("une ancienne grille sans auteur prend le nom de celui qui la reconnaît", () => {
  const song = { id: "c1", zg: write("a") };
  assert.equal(findMine(song, "tom", SONG_FIELD), undefined);
  claimFirstSheet(song, { id: "tom", by: "Tom" });
  assert.equal(findMine(song, "tom", SONG_FIELD).by, "Tom");
  // Repartir d'une copie remplace sa grille, sans lui en faire une deuxième.
  assert.equal(startSheet(song, { owner: "tom", by: "Tom" }, write("b"), SONG_FIELD), GROUP);
  assert.deepEqual([song.zg.e[0].tx, song.gs], ["b", undefined]);
});
