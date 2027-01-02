/** Céilí : durée la plus fréquente, sets déjà joués, filtres du répertoire. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { findUsualLength } from "../../src/js/core/tunes/usual-length.js";
import { putUsualFirst } from "../../src/js/features/databases/versions/usual-version.js";
import { readFigures } from "../../src/js/features/ceilidh/model/known-sets.js";
import { compareNames } from "../../src/js/features/ceilidh/model/played-sets.js";
import { isSameTune } from "../../src/js/features/ceilidh/model/repeats.js";
import {
  filterTunes,
  listChoices,
  NO_FILTER,
} from "../../src/js/features/ceilidh/model/repertoire.js";

/** Deux parties reprises de `bars` mesures écrites. */
const write = (bars, note = "G") => {
  const part = Array(bars).fill(`${note}ABc dedB`).join("|");
  return `X:1\nT:Essai\nR:reel\nM:4/4\nL:1/8\nK:G\n|:${part}:|\n|:${part}:|`;
};

test("la durée que le plus de versions ont en commun l'emporte", () => {
  const scores = [write(4), write(8), write(4), write(8), write(8)];
  const usual = findUsualLength(scores);
  assert.deepEqual(usual, { bars: 32, parts: 2, index: 1, count: 3, total: 5 });
});

test("à égalité, la première version est gardée ; sans partition lisible, rien", () => {
  assert.equal(findUsualLength([write(4), write(8)]).index, 0);
  assert.equal(findUsualLength(["", "texte"]), null);
});

test("la version de la bonne durée passe devant, les autres restent", () => {
  const record = { k: "a", abc: write(4), key: "D maj" };
  record.alts = [
    { abc: write(8, "B"), key: "G maj" },
    { abc: write(8), key: "A maj" },
  ];
  const result = putUsualFirst(record);
  assert.equal(result.key, "G maj");
  assert.deepEqual(
    result.alts.map(({ key }) => key),
    ["D maj", "A maj"],
  );
  assert.equal(putUsualFirst(result), result);
  const single = { abc: write(4) };
  assert.equal(putUsualFirst(single), single);
});

test("les figures se lisent dans un texte", () => {
  const read = (text) => readFigures(text).map(({ rhythm, bars }) => `${rhythm} ${bars}`);
  assert.deepEqual(read("Reels 128, 2 x slip jig 48\n160 hornpipe"), [
    "reel 128",
    "slip jig 48",
    "slip jig 48",
    "hornpipe 160",
  ]);
  assert.deepEqual(read("rien"), []);
});

test("un set se retrouve malgré un nom un peu différent", () => {
  assert.equal(compareNames("Caledonian Set", "the caledonian (Clare)"), 2);
  assert.equal(compareNames("Caledonian", "Long Caledonian Set"), 1);
  assert.equal(compareNames("Set", "Sligo"), 0);
});

test("même morceau : ni le titre seul, ni deux numéros différents", () => {
  const tune = { id: 1, title: "The Essai", rhythm: "reel" };
  assert.ok(isSameTune(tune, { id: 2, title: "Essai", rhythm: "reel" }));
  assert.ok(!isSameTune(tune, { id: 2, title: "Essai", rhythm: "jig" }));
  assert.ok(!isSameTune({ ...tune, tsid: 5 }, { ...tune, id: 2, tsid: 6 }));
});

test("les filtres du répertoire ne proposent que ce qui existe", () => {
  const tunes = [
    { title: "B", rhythm: "reel", bars: 32, parts: 2, key: "G maj" },
    { title: "A", rhythm: "reel", bars: 48, parts: 3, key: "D maj" },
    { title: "C", rhythm: "jig", bars: 32, parts: 2, key: "D maj" },
  ];
  const filters = { ...NO_FILTER, rhythm: "reel" };
  const choices = listChoices(tunes, filters);
  assert.deepEqual(choices.bars, ["32", "48"]);
  assert.deepEqual(choices.rhythm, ["jig", "reel"]);
  const titles = filterTunes(tunes, "", filters).map(({ title }) => title);
  assert.deepEqual(titles, ["A", "B"]);
});
