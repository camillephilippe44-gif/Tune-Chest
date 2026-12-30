/** Filtres et tri des vidéos (src/js/features/videos/list-filters.js). */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as filters from "../../src/js/features/videos/list-filters.js";

const create = (name, t, kind, more = {}) => ({
  ...{ name, t, kind, lesson: "" },
  isStarred: () => false,
  ...more,
});
const videos = [
  create("Le Roll", 3, filters.ONLINE, { isStarred: () => true }),
  create("Vidéo du 3 janv.", 1, filters.FILMED, { lesson: "c1" }),
  create("Jig d’Anna", 2, filters.IMPORTED),
];
const show = (changes) =>
  videos
    .filter((video) => filters.matchesFilters(video, { ...filters.NO_FILTERS, ...changes }))
    .map(({ t }) => t);

test("sorte, mises de côté, nom et cours se combinent", () => {
  assert.deepEqual(show({}), [3, 1, 2]);
  assert.deepEqual(show({ kind: filters.ONLINE }), [3]);
  assert.deepEqual(show({ kind: filters.STARRED }), [3]);
  assert.deepEqual(show({ text: "anna jig" }), [2]);
  assert.deepEqual(show({ lesson: "c1" }), [1]);
  assert.deepEqual(show({ lesson: "c1", kind: filters.ONLINE }), []);
});

test("seules les sortes présentes sont proposées, avec leur nombre", () => {
  const found = filters.countKinds(videos.slice(1)).map(({ kind, count }) => [kind, count]);
  assert.deepEqual(found, [
    [filters.ALL, 2],
    [filters.FILMED, 1],
    [filters.IMPORTED, 1],
  ]);
});

test("les vidéos d’avant ce classement sont reconnues à leur nom", () => {
  assert.equal(filters.findKind({ name: "Vidéo du 3 janv. à 10:00" }), filters.FILMED);
  assert.equal(filters.findKind({ name: "IMG 1234" }), filters.IMPORTED);
  assert.equal(filters.findKind({ name: "Mon air", src: filters.FILMED }), filters.FILMED);
});

test("tri : récentes, anciennes, nom", () => {
  const order = (name) => filters.sortVideos(videos, name).map(({ t }) => t);
  assert.deepEqual(order("recent"), [3, 2, 1]);
  assert.deepEqual(order("oldest"), [1, 2, 3]);
  assert.deepEqual(order("name"), [2, 3, 1]);
});
