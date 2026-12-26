/** Suites : découpe des partitions, fins et enchaînements, filtres, tailles d'affichage. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  getMelody,
  listBars,
  splitLastBar,
  takeOpening,
} from "../../src/js/features/sets/abc-text.js";
import {
  applyEnding,
  getPreview,
  hasEnding,
  isLastBarKept,
  keepForTunes,
  keepLastBar,
  readEnding,
  resetEnding,
  setExtraBarCount,
  writeEditedEnding,
  writeEnding,
} from "../../src/js/features/sets/ending.js";
import {
  areFiltersChanged,
  DEFAULT_FILTERS,
  filterSets,
  fromMusician,
  sortSets,
  WITHOUT_CONTEXT,
} from "../../src/js/features/sets/filters.js";
import { findLargest, findLargestScale } from "../../src/js/features/sets/layout.js";
import {
  describePublished,
  listIdsToPublish,
  publishTunes,
} from "../../src/js/features/sets/visibility.js";

const HEADERS = "X:1\nT:Essai\nM:4/4\nL:1/8\nK:D";
const TUNE = {
  id: 7,
  abc: `${HEADERS}\n|:A2FA dAFA|B2GB dBGB|\nA2FA dAFA|BAGF E2D2|G4 A4|F4 D4:|`,
};

test("partition : la musique tient sur une ligne, sans barre au début ni à la fin", () => {
  assert.equal(getMelody(`${HEADERS}\n|:A4 B4| % note\nc4 d4:|`), "A4 B4| c4 d4");
  assert.equal(getMelody("pas de ligne K"), "");
  assert.equal(listBars("A4|  |z8|").length, 2);
});

test("partition : les quatre premières mesures, levée en plus", () => {
  assert.match(takeOpening(TUNE.abc), /BAGF E2D2\|\]$/);
  const withPickup = takeOpening(`${HEADERS}\nA2|A2FA dAFA|B2GB dBGB|A2FA dAFA|BAGF E2D2|G8|`);
  assert.match(withPickup, /^X:1\nM:4\/4\nL:1\/8\nK:D\nA2\|.*BAGF E2D2\|\]$/);
});

test("partition : la dernière mesure se remplace sans toucher au reste", () => {
  const last = splitLastBar(TUNE.abc);
  assert.equal(last.bar, "F4 D4");
  assert.equal(last.replaceWith("F4 E4"), TUNE.abc.replace("F4 D4:|", " F4 E4 :|"));
  assert.equal(splitLastBar("sans musique"), null);
});

test("fin d'un morceau : écrite, lue, puis remise comme dans le morceau", () => {
  const set = { ids: [7, 8] };
  writeEnding(set, 7, { lastBar: "F4 E4", extraBars: ["G8", "A8"] });
  assert.deepEqual(set.tr, { 7: "F4 E4‖G8 | A8" });
  assert.deepEqual(readEnding(set, 7).extraBars, ["G8", "A8"]);
  assert.match(applyEnding(set, TUNE), /F4 E4 :\|\nG8 \| A8 \|\]$/);
  assert.match(getPreview(set, TUNE).abc, /A2FA dAFA\|\| F4 E4 \|\nG8 \| A8 \|\]$/);
  assert.equal(getPreview(set, TUNE).endingBarCount, 3);
  assert.equal(hasEnding(set, 7), true);
  resetEnding(set, 7);
  assert.equal("tr" in set, false);
  assert.equal(applyEnding(set, TUNE), TUNE.abc);
});

test("aperçu : toujours la dernière mesure du morceau, même sans transition", () => {
  const { abc, endingBarCount } = getPreview({}, TUNE);
  assert.match(abc, /A2FA dAFA\|\| F4 D4 \|\]$/);
  assert.equal(endingBarCount, 1);
  const oneBar = { id: 1, abc: `${HEADERS}\nA8|]` };
  assert.equal(getPreview({}, oneBar).endingBarCount, 0);
});

test("mesures en plus : la dernière mesure est répétée, puis retirée", () => {
  const set = {};
  assert.equal(setExtraBarCount(set, TUNE, 2), true);
  assert.deepEqual(readEnding(set, 7).extraBars, ["F4 D4", "F4 D4"]);
  setExtraBarCount(set, TUNE, 0);
  assert.equal(hasEnding(set, 7), false);
  assert.equal(setExtraBarCount(set, { id: 9, abc: "" }, 1), false);
});

test("fin réécrite : une mesure identique à celle du morceau n'est pas enregistrée", () => {
  const set = {};
  assert.equal(writeEditedEnding(set, TUNE, "F4  D4 | G8 |]"), true);
  assert.deepEqual(set.tr, { 7: "‖G8" });
  assert.equal(writeEditedEnding(set, TUNE, " | "), false);
});

test("dernière mesure gardée : un choix visible, que la musique ne change pas", () => {
  const set = {};
  writeEnding(set, 7, { lastBar: "F4 E4", extraBars: [] });
  keepLastBar(set, 7);
  assert.deepEqual(set, { kb: { 7: 1 } });
  assert.equal(isLastBarKept(set, 7), true);
  assert.equal(applyEnding(set, TUNE), TUNE.abc);
  // Écrire une transition, ou revenir en arrière, annule ce choix.
  writeEnding(set, 7, { lastBar: "F4 E4", extraBars: [] });
  assert.equal(isLastBarKept(set, 7), false);
  keepLastBar(set, 7);
  resetEnding(set, 7);
  assert.deepEqual(set, {});
});

test("fins gardées seulement pour les morceaux encore dans la suite", () => {
  const set = { tr: { 7: "A8", 8: "B8" } };
  assert.deepEqual(keepForTunes(set.tr, [8, 9]), { 8: "B8" });
  assert.equal(keepForTunes(set.tr, [9]), undefined);
});

const ENTRIES = [
  {
    set: { name: "Bal", ids: [1, 2], ctx: ["Bal"], num: 2, t: 1 },
    titles: ["Kesh"],
    barCount: 64,
    toLearnCount: 2,
  },
  { set: { name: "Aoife", ids: [1, 2, 3], from: "Aoife", t: 3 }, titles: ["Out"], barCount: 96 },
  { set: { name: "Zoé", ids: [1], num: 1, t: 2 }, titles: ["Banshee"], barCount: 32 },
];
const includes = (text, query) => text.toLowerCase().includes(query);
const namesOf = (entries) => entries.map(({ set }) => set.name);
const search = (filters) =>
  namesOf(filterSets(ENTRIES, { ...DEFAULT_FILTERS, ...filters }, includes));

test("filtres : texte, répertoire et origine", () => {
  assert.deepEqual(search({ text: "kesh" }), ["Bal"]);
  assert.deepEqual(search({ context: "Bal" }), ["Bal"]);
  assert.deepEqual(search({ context: WITHOUT_CONTEXT }), ["Aoife", "Zoé"]);
  assert.deepEqual(search({ origin: "me" }), ["Bal", "Zoé"]);
  assert.deepEqual(search({ origin: "oth" }), ["Aoife"]);
  assert.deepEqual(search({ origin: fromMusician("Aoife") }), ["Aoife"]);
  assert.deepEqual(search({ learning: "some" }), ["Bal"]);
  assert.deepEqual(search({ learning: "none" }), ["Aoife", "Zoé"]);
  assert.equal(areFiltersChanged(DEFAULT_FILTERS), false);
  assert.equal(areFiltersChanged({ ...DEFAULT_FILTERS, sort: "num" }), true);
});

test("tri : les suites sans numéro passent à la fin", () => {
  assert.deepEqual(namesOf(sortSets(ENTRIES, "num")), ["Zoé", "Bal", "Aoife"]);
  assert.deepEqual(namesOf(sortSets(ENTRIES, "recent")), ["Aoife", "Zoé", "Bal"]);
  assert.deepEqual(namesOf(sortSets(ENTRIES, "bars")), ["Aoife", "Bal", "Zoé"]);
  assert.deepEqual(namesOf(sortSets(ENTRIES, "n")), ["Aoife", "Bal", "Zoé"]);
});

test("plein écran : la plus grande taille qui tient", () => {
  assert.equal(
    findLargest(10, 40, (size) => size <= 23),
    23,
  );
  assert.equal(
    findLargest(10, 40, () => false),
    10,
  );
  assert.equal(
    findLargestScale(0.3, () => true),
    1,
  );
  assert.ok(Math.abs(findLargestScale(0.3, (scale) => scale <= 0.6) - 0.6) < 0.01);
});

test("suite rendue visible : tous ses morceaux le deviennent", () => {
  const set = { ids: [1, 2] };
  assert.deepEqual(listIdsToPublish(set), [1, 2]);
  assert.deepEqual(listIdsToPublish(set, { ids: ["1", "2"], priv: 1 }), [1, 2]);
  assert.deepEqual(listIdsToPublish({ ...set, priv: 1 }), []);
  const tunes = [{ id: 1, priv: 1 }, { id: 2 }];
  assert.equal(publishTunes([...tunes, tunes[0]]), 1);
  assert.deepEqual(tunes, [{ id: 1 }, { id: 2 }]);
  assert.equal(describePublished(0), "");
});

test("suite déjà visible : seuls les morceaux ajoutés sont rendus visibles", () => {
  assert.deepEqual(listIdsToPublish({ ids: [1, 2, 3] }, { ids: ["1", "2"] }), [3]);
});

test("nom automatique d'une suite : il suit ses morceaux, sauf s'il a été choisi", async () => {
  const { provide } = await import("../../src/js/bridges/registry.js");
  const titles = { 1: "Alpha", 2: "Bravo", 3: "Charlie" };
  provide({ findTune: (id) => titles[id] && { id, title: titles[id] } });
  const { changeSetTunes, hasAutomaticName } =
    await import("../../src/js/features/sets/automatic-name.js");
  const set = { name: "Alpha / Bravo", ids: ["1", "2"] };
  changeSetTunes(set, ["2", "1"]);
  assert.equal(set.name, "Bravo / Alpha");
  changeSetTunes(set, ["2", "3"]);
  assert.equal(set.name, "Bravo / Charlie");
  assert.equal(hasAutomaticName({ name: "Charlie / Alpha", ids: ["1", "3"] }), true);
  const named = { name: "La suite de Paddy", ids: ["1", "2"] };
  changeSetTunes(named, ["3"]);
  assert.equal(named.name, "La suite de Paddy");
});
