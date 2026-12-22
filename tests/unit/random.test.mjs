/** Écran Aléatoire : tirages au sort (src/js/features/random/draw.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  countTunesInKey,
  drawReplacement,
  drawSet,
  listKeys,
  pickKey,
  pickMysteryTune,
  simplifyKey,
} from "../../src/js/features/random/draw.js";

const first = () => 0;
const last = () => 0.999;
const tools = { normalizeTitle: (title) => title.toLowerCase(), random: first };
const OPTIONS = {
  rhythm: "reel",
  size: 3,
  bars: "",
  level: 0,
  differentKeys: true,
  knownOnly: true,
};

const tune = (id, key, extra = {}) => ({
  id,
  title: `Morceau ${id}`,
  key,
  rhythm: "reel",
  abc: "X:1",
  bars: 32,
  ...extra,
});
const ids = (tunes) => tunes.map(({ id }) => id);

test("les tonalités s'écrivent de façon uniforme, dorien avec mineur", () => {
  assert.equal(simplifyKey("E dorian"), "E min");
  assert.equal(simplifyKey("F♯ dor"), "F# min");
  assert.equal(simplifyKey(" G maj "), "G maj");
});

test("le dé suit l'instrument, ou le catalogue sans instrument", () => {
  const tunes = [tune(1, "D maj"), tune(2, "E dor"), tune(3, "E min"), tune(4, "?")];
  assert.deepEqual(listKeys(tunes, ""), ["D maj", "E min"]);
  assert.equal(listKeys(tunes, "flute").length, 7);
  assert.equal(listKeys(tunes, "flute2").length, 10);
  assert.equal(countTunesInKey(tunes, "E min"), 2);
});

test("le dé ne donne pas deux fois de suite la même tonalité, sauf s'il n'y en a qu'une", () => {
  assert.equal(pickKey(["D maj", "G maj"], "D maj", first), "G maj");
  assert.equal(pickKey(["D maj"], "D maj", first), "D maj");
});

test("une suite évite les tonalités et les titres déjà pris", () => {
  const tunes = [
    tune(1, "D maj"),
    tune(2, "D maj"),
    tune(3, "G maj"),
    tune(4, "A min", { title: "MORCEAU 1" }),
  ];
  assert.deepEqual(ids(drawSet(tunes, OPTIONS, tools)), [1, 3, 2]);
});

test("une suite respecte rythme, mesures, niveau et morceaux connus", () => {
  const tunes = [
    tune(1, "D maj", { rhythm: "jig" }),
    tune(2, "D maj", { bars: 16 }),
    tune(3, "D maj", { learn: true, lvl: 3 }),
    tune(4, "D maj", { lvl: 1 }),
    tune(5, "D maj", { lvl: 2 }),
    tune(6, "D maj", { lvl: 3, abc: "" }),
  ];
  const strict = { ...OPTIONS, bars: "32", level: 2 };
  assert.deepEqual(ids(drawSet(tunes, strict, tools)), [5]);
  assert.deepEqual(ids(drawSet(tunes, { ...strict, knownOnly: false }, tools)), [3, 5]);
});

test("le remplaçant n'est pas déjà dans la suite et préfère une tonalité libre", () => {
  const tunes = [tune(1, "D maj"), tune(2, "G maj"), tune(3, "G maj"), tune(4, "A min")];
  const currentSet = [tunes[0], tunes[1]];
  assert.equal(drawReplacement(tunes, currentSet, 0, OPTIONS, tools).id, 4);
  assert.equal(drawReplacement(tunes, currentSet, 1, OPTIONS, tools).id, 3);
  assert.equal(drawReplacement(currentSet, currentSet, 0, OPTIONS, tools), undefined);
});

test("le remplaçant fonctionne même si un morceau de la suite a été supprimé", () => {
  const tunes = [tune(1, "D maj"), tune(2, "G maj")];
  assert.equal(drawReplacement(tunes, [tunes[0], undefined], 1, OPTIONS, tools).id, 2);
});

test("le morceau mystère change à chaque fois et ignore les morceaux à apprendre", () => {
  const tunes = [tune(1, "D maj"), tune(2, "G maj"), tune(3, "A min", { learn: true })];
  assert.equal(pickMysteryTune(tunes, "", tunes[0], first).id, 2);
  assert.equal(pickMysteryTune(tunes, "", tunes[1], last).id, 1);
  assert.equal(pickMysteryTune(tunes, "polka", null, first), undefined);
});
