/** Un programme de céilí vu comme des titres du Live, par figure ou par set. Morceaux inventés. */
import "./setup.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import { planScore } from "../../src/js/features/live-view/score-plan.js";
import * as titles from "../../src/js/features/ceilidh/live/titles.js";

const TUNES = { 1: { id: "1", title: "Alpha", rhythm: "reel", key: "G maj", bars: 32, parts: 2 } };
provide({
  findTune: (id) => TUNES[id],
  translation: { language: "fr", translate: (text) => text },
});

const reel = {
  r: "reel",
  bars: 128,
  items: [
    { id: "1", k: 3 },
    { t: "Bravo", key: "D", k: 1 },
  ],
};
const free = { r: "reel", bars: 0, items: [], n: "fling en fin" };
const jig = { r: "jig", bars: 96, items: [{ id: "supprimé" }] };
const first = { name: "Premier set", figs: [reel, free] };
const second = { name: "Second set", figs: [jig] };
const PROGRAM = { name: "Bal", sets: [first, second] };
const createBody = (figures) => figures;

test("une page par figure : le nom de chaque set, puis ses morceaux", () => {
  const lines = titles.listLines(PROGRAM, { isBySet: false, createBody });
  assert.deepEqual(
    lines.map(({ title }) => title),
    ["1. Premier set", "Alpha / Bravo", "à remplir", "2. Second set", "à remplir"],
  );
  assert.equal(lines[1].tag, "reel · 128 mes. · ♩\u00a0118");
  assert.equal(lines[2].tag, "reel · libre · ♩\u00a0118");
  assert.equal(lines[2].remark, "fling en fin");
});

test("une page par set : toutes ses figures, avec leur nom", () => {
  const [line] = titles.listLines(PROGRAM, { isBySet: true, createBody });
  assert.equal(line.detail, "reel 128 · reel");
  assert.deepEqual(
    line.createBody().map(({ name }) => name),
    ["Figure 1 · reel · 128 mes. · ♩\u00a0118", "Figure 2 · reel · ♩\u00a0118"],
  );
});

test("tonalité, parties et nombre de fois, même sans la partition", () => {
  const described = titles.listTunes(reel).map(titles.describeTune);
  assert.deepEqual(described, ["G maj · 2 parties · ×3", "D · ×1"]);
});

test("on retrouve sa place en passant des figures aux sets", () => {
  const place = titles.getPlace(PROGRAM, false, 2);
  assert.equal(place.figure, jig);
  assert.equal(titles.findTitle(PROGRAM, true, place), 1);
  assert.equal(titles.findTitle(PROGRAM, false, { set: second }), 2);
  assert.equal(titles.findTitle(PROGRAM, false, { set: first, figure: jig }), -1);
});

test("quatre mesures ne s'étirent pas sur une portée de huit", () => {
  assert.equal(planScore(1144, 16, 4).barsPerLine, 4);
});
