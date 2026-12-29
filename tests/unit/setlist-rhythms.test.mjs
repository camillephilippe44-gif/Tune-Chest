/** Rythme affiché dans une setlist : le détail d'un medley (songs/setlist-items.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

const SETS = {
  mixed: { rhythm: "medley", rhythms: ["strathspey", "reel", "reel", "?", "jig"] },
  unknown: { rhythm: "medley", rhythms: ["", "?"] },
  same: { rhythm: "reel", rhythms: ["reel", "single reel"] },
};
provide({
  translation: { language: "fr", translate: (text) => text },
  findBandSet: (id) => ({ name: id, titles: id, parts: [], tunes: [], ...SETS[id] }),
  writeBandFirstNames: (text) => text,
  getSetCategoryLabel: (category) => category,
});
const { describeItems } = await import("../../src/js/features/songs/setlist-items.js");
const getTag = (id) => describeItems({ items: [{ k: "z", z: id }] })[0].tag;

test("un medley donne ses rythmes dans l'ordre joué", () => {
  assert.equal(getTag("mixed"), "strathspey / reel / jig");
  assert.equal(getTag("unknown"), "medley");
  assert.equal(getTag("same"), "reel");
});
