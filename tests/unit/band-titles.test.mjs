/** Recherche, filtres et rangement du répertoire du groupe (src/js/features/band/repertoire/). */
import assert from "node:assert/strict";
import test from "node:test";

const folder = "../../src/js/features/band/repertoire";
const filters = await import(`${folder}/title-filters.js`);
const { sortTitles } = await import(`${folder}/title-order.js`);

const create = (kind, title, rhythm, more = {}) => ({
  kind,
  title,
  text: title,
  rhythm,
  rhythms: [rhythm],
  keys: [],
  singers: [],
  missing: [],
  ...more,
});
const TITLES = [
  create("c", "Banks", "c", { rhythms: [], singers: ["Rémi", "Cam"], missing: ["duration"] }),
  create("z", "Mélange", "medley", { rhythms: ["medley", "jig", "reel"], keys: ["D", "Edor"] }),
  create("m", "Cooley's", "reel", { keys: ["Edor"], missing: ["grid"] }),
  create("z", "Des jigs", "jig", { keys: ["G"] }),
];
const search = (changes) =>
  filters.filterTitles(TITLES, { ...filters.NO_FILTER, ...changes }).map(({ title }) => title);

test("un medley se trouve sous chacun de ses rythmes", () => {
  assert.deepEqual(search({ rhythm: "reel" }), ["Mélange", "Cooley's"]);
  assert.deepEqual(search({ rhythm: "medley" }), ["Mélange"]);
});

test("les filtres s'ajoutent", () => {
  assert.equal(search({}).length, 4);
  assert.deepEqual(search({ key: "Edor", missing: "grid" }), ["Cooley's"]);
  assert.deepEqual(search({ singer: "Cam" }), ["Banks"]);
  assert.deepEqual(search({ text: "melange" }), ["Mélange"]);
  assert.equal(filters.countFilters({ ...filters.NO_FILTER, text: "a", key: "D" }), 1);
});

test("choix proposés, et filtre oublié quand il ne sert plus", () => {
  const choices = filters.listChoices(TITLES);
  assert.deepEqual(choices.rhythm.slice(0, 2), ["reel", "jig"]);
  assert.deepEqual(choices.singer, ["Cam", "Rémi"]);
  assert.deepEqual(choices.missing, ["grid", "duration"]);
  const kept = filters.keepUsefulFilters({ text: "x", rhythm: "jig", singer: "Tom" }, choices);
  assert.deepEqual(kept, { text: "x", rhythm: "jig", singer: "" });
});

test("tonalités écrites de plusieurs façons", () => {
  assert.deepEqual(filters.listKeyLabels("D maj / E dor / B min"), ["D", "Edor", "Bm"]);
  assert.deepEqual(filters.listKeyLabels("Dmaj/Am"), ["D", "Am"]);
  assert.deepEqual(filters.listKeyLabels("?"), []);
  assert.deepEqual(filters.listKeyLabels(undefined), []);
});

test("rangement par nom, par rythme ou par type", () => {
  const sort = (order) => sortTitles(TITLES, order).map(({ group, title }) => group || title);
  assert.deepEqual(sort("n"), ["Banks", "Cooley's", "Des jigs", "Mélange"]);
  assert.deepEqual(sort("t").slice(0, 3), ["z", "Des jigs", "Mélange"]);
  const byRhythm = ["reel", "Cooley's", "jig", "Des jigs", "medley", "Mélange", "c", "Banks"];
  assert.deepEqual(sort("r"), byRhythm);
});

test("actuel ou en réserve ; un morceau suit ses sets", async () => {
  const reserve = await import(`${folder}/reserve.js`);
  const band = {
    zs: [
      { id: "z1", it: [{ tid: "a" }, { tid: "b" }] },
      { id: "z2", rsv: 1, it: [{ tid: "b" }, { tid: "c" }] },
    ],
  };
  const isOld = (id) => reserve.isTuneInReserve(band, { id });
  assert.deepEqual(["a", "b", "c", "seul"].map(isOld), [false, false, true, false]);
  const titles = band.zs.map((set) => ({ id: set.id, isInReserve: reserve.isInReserve(set) }));
  const keep = (place) => reserve.keepPlace(titles, place).map(({ id }) => id);
  assert.deepEqual(keep(reserve.CURRENT), ["z1"]);
  assert.deepEqual(keep(reserve.RESERVE), ["z2"]);
  assert.deepEqual(keep(reserve.EVERYTHING), ["z1", "z2"]);
});
