/** Mes morceaux : filtres, groupes, tonalités par partie, liens d'écoute. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_FILTERS,
  filterTunes,
  isSearching,
} from "../../src/js/features/catalog/filters.js";
import { groupTunes, sortTunes } from "../../src/js/features/catalog/grouping.js";
import { changePartKey, describeInterval, splitKey } from "../../src/js/features/catalog/keys.js";
import {
  describeSite,
  findChannelName,
  getAppUrl,
  widenChannelSearch,
} from "../../src/js/features/catalog/platforms.js";
import {
  describeProgress,
  getProgress,
  markLearned,
  setProgress,
} from "../../src/js/shared/learning-progress.js";

const NOW = Date.parse("2026-12-23T10:00:00");
const DAY = 864e5;
const TUNES = [
  { title: "Banshee", rhythm: "reel", key: "G maj", from: "Aoife", added: NOW - 40 * DAY },
  { title: "Cooley's", rhythm: "single reel", key: "E min", sty: "Clare, Kerry", stars: 3 },
  { title: "Kesh", rhythm: "jig", key: "G maj", ctx: ["Bal", "Oublié"], added: NOW, lvl: 2 },
  { title: "Morrison's", rhythm: "jig", key: "E dor", learn: true, wip: true },
  { title: "Essai", rhythm: "jig", key: "D maj", draft: 1 },
];
const TOOLS = {
  now: NOW,
  matchesText: (title, text) => title.toLowerCase().includes(text),
  getStyles: ({ sty }) => (sty || "").split(", "),
};
const GROUP_TOOLS = { rankRhythm: (name) => ["reel", "jig"].indexOf(name), contexts: ["Bal"] };

const listTitles = (filters, tab = "cat") =>
  filterTunes(TUNES, { ...DEFAULT_FILTERS, ...filters }, tab, TOOLS).map(({ title }) => title);
const listLabels = (grouping) =>
  groupTunes(TUNES.slice(0, 3), grouping, "title", GROUP_TOOLS).map(({ label }) => label);

test("brouillons et morceaux à apprendre ne se mélangent pas aux morceaux connus", () => {
  assert.deepEqual(listTitles({}), ["Banshee", "Cooley's", "Kesh"]);
  assert.deepEqual(listTitles({}, "learn"), ["Morrison's"]);
  assert.deepEqual(listTitles({ dr: "1" }), ["Essai"]);
});

test("les filtres se cumulent", () => {
  assert.deepEqual(listTitles({ r: "reel" }), ["Banshee", "Cooley's"]);
  assert.deepEqual(listTitles({ r: "reel", sty: "Kerry" }), ["Cooley's"]);
  assert.deepEqual(listTitles({ sty: "__none" }), ["Banshee", "Kesh"]);
  assert.deepEqual(listTitles({ or: "me" }), ["Cooley's", "Kesh"]);
  assert.deepEqual(listTitles({ or: "u:Aoife" }), ["Banshee"]);
  assert.deepEqual(listTitles({ d: "7" }), ["Kesh"]);
  assert.deepEqual(listTitles({ lv: "0" }), ["Banshee", "Cooley's"]);
  assert.deepEqual(listTitles({ q: "ke" }), ["Kesh"]);
});

test("un tri ou un regroupement n'est pas une recherche", () => {
  assert.equal(isSearching({ ...DEFAULT_FILTERS, g: "key", o: "stars" }, "cat"), false);
  assert.equal(isSearching({ ...DEFAULT_FILTERS, r: "jig" }, "cat"), true);
});

test("groupes : single reel avec les reels, inconnus à la fin", () => {
  assert.deepEqual(listLabels("rhythm"), ["reel", "jig"]);
  assert.deepEqual(listLabels("ctx"), ["🗂 Bal", "Hors répertoire"]);
  assert.deepEqual(listLabels("stars"), ["★★★", "Non noté"]);
  assert.deepEqual(listLabels("lvl"), ["♪♪ Assez bien", "Pas de niveau"]);
  assert.deepEqual(listLabels(""), ["Tous les morceaux"]);
});

test("tri par date, note ou titre", () => {
  const sort = (o, d = "") => sortTunes(TUNES.slice(0, 3), { o, d }).map(({ title }) => title[0]);
  assert.deepEqual(sort("title"), ["B", "C", "K"]);
  assert.deepEqual(sort("title", "365"), ["K", "B", "C"]);
  assert.deepEqual(sort("oldest"), ["C", "B", "K"]);
  assert.deepEqual(sort("stars"), ["C", "B", "K"]);
});

test("tonalité par partie : une partie vide suit la première", () => {
  assert.deepEqual(splitKey("D dor"), { tonic: "D", mode: "dor" });
  assert.deepEqual(splitKey("?"), { tonic: "?", mode: "maj" });
  assert.deepEqual(changePartKey(undefined, 2, "A mix"), ["", "", "A mix"]);
  assert.deepEqual(changePartKey(["", "G maj", "A mix"], 2, ""), ["", "G maj"]);
  assert.equal(changePartKey(["", "G maj"], 1, ""), undefined);
});

test("intervalle de transposition en toutes lettres", () => {
  assert.equal(describeInterval(5), "+2 tons ½ · 5 demi-tons");
  assert.equal(describeInterval(-1), "−½ ton · 1 demi-ton");
  assert.equal(describeInterval(2), "+1 ton · 2 demi-tons");
  assert.equal(describeInterval(12), "+6 tons (octave) · 12 demi-tons");
});

test("nom du site d'un lien", () => {
  assert.equal(describeSite("https://music.youtube.com/watch?v=1").name, "YouTube");
  assert.equal(describeSite("https://link.deezer.com/s/1").name, "Deezer");
  assert.equal(describeSite("https://aoife.bandcamp.com/album").name, "Bandcamp");
  assert.equal(describeSite("https://www.exemple.fr/x").name, "exemple.fr");
  assert.equal(findChannelName("https://www.youtube.com/@BenFiddle"), "Benoît Volant");
});

test("sur iPhone, un lien s'ouvre dans l'appli du site", () => {
  assert.equal(getAppUrl("https://youtu.be/abc"), "youtube://www.youtube.com/watch?v=abc");
  assert.equal(getAppUrl("https://open.spotify.com/intl-fr/track/1"), "spotify:track:1");
  assert.equal(getAppUrl("https://exemple.fr"), null);
  assert.equal(
    widenChannelSearch("https://www.youtube.com/@benfiddle/search?query=Kesh"),
    "https://www.youtube.com/results?search_query=Beno%C3%AEt%20Volant%20Kesh",
  );
});

test("transposer part de la tonalité corrigée dans l'appli, pas de celle de l'ABC", async () => {
  const { transposeAbc, transposeKeyName } =
    await import("../../src/js/shared/music/transpose-abc.js");
  const transpose = (abcKey, goal, key) =>
    transposeAbc(`X:1\nK:${abcKey}\nB2 dB fBdB|`, goal, key).abc.split("\n").slice(1).join("\n");
  const toG = { tonic: "G" };
  // Même armure (sol mineur, si bémol majeur) : les notes descendent d'une tierce mineure.
  assert.equal(transpose("Gm", toG, "Bb maj"), "K:G\nG2 BG dGBG|");
  assert.equal(transpose("Bb", toG, "Bb maj"), "K:G\nG2 BG dGBG|");
  assert.equal(transpose("Gm", { semi: -3 }, "Bb maj"), "K:G\nG2 BG dGBG|");
  // Autre armure : les notes entendues (si, ré, fa dièse) descendent d'autant.
  assert.equal(transpose("G", toG, "Bb maj"), "K:G\n^G2 BG ^dGBG|");
  // Tonalité inconnue : celle de l'ABC.
  assert.equal(transpose("Bb", toG, "?"), "K:G\nG2 BG dGBG|");
  assert.equal(transpose("Edor", { tonic: "A" }, "E dor"), "K:Ador\ne2 ge bege|");
  assert.equal(transposeKeyName("E min", 2), "F# min");
  assert.equal(transposeKeyName("", 2), "");
});

test("fiche et ABC : rythme, compositeur et tonalités restent ensemble", async () => {
  const { readChangedFields, setComposer, setRhythm, writeKeys } =
    await import("../../src/js/shared/music/abc-fields.js");
  const { readMelody } = await import("../../src/js/shared/music/abc-melody.js");
  const { readTunes } = await import("../../src/js/core/tunes/read-tunes.js");
  const music = '"Gm"B2 dB fBeB|"A#"c2 ^ec g_cec||\n[K:Dmix]f2 df bfcf|g4 z4|]';
  const abc = `X:1\nT:Essai\nR:jig\nM:4/4\nL:1/8\nK:Gm\n${music}`;
  const tune = { title: "Essai", rhythm: "jig", key: "Bb maj", parts: 2, abc };
  setRhythm(tune, "reel");
  setComposer(tune, "Ed Reavy");
  writeKeys(tune);
  // Même armure : seule la ligne K: change.
  assert.equal(tune.abc, `X:1\nT:Essai\nR:reel\nM:4/4\nL:1/8\nC:Ed Reavy\nK:Bb\n${music}`);
  // Autre armure : les notes entendues restent les mêmes.
  const heard = readMelody(tune.abc.replace(/\[K.*/s, "")).pitches;
  Object.assign(tune, { key: "D maj", pk: ["", "A mix"] });
  writeKeys(tune);
  assert.match(tune.abc, /^%keys: D maj \/ A mix\nK:D$/m);
  assert.match(tune.abc, /"Gm"_B2 dB =fB_eB\|"A#"=c2 \^ec/);
  assert.ok(tune.abc.includes("[K:Dmix]f2 df bfcf"));
  assert.deepEqual(readMelody(tune.abc.replace(/\[K.*/s, "")).pitches, heard);
  // L'import retrouve tout.
  const [read] = readTunes(tune.abc, () => null);
  assert.deepEqual(
    [read.key, read.pk, read.rhythm, read.comp],
    ["D maj", ["", "A mix"], "reel", "Ed Reavy"],
  );
  // Texte changé à la main : la fiche suit, sauf ce qui n'a pas changé.
  const former = tune.abc;
  tune.abc = former
    .replace("K:D\n", "K:Edor\n")
    .replace(/^%keys.*\n/m, "")
    .replace("R:reel", "R:Polka");
  readChangedFields(tune, former);
  assert.deepEqual(
    [tune.key, tune.pk, tune.rhythm, tune.title],
    ["E dor", undefined, "polka", "Essai"],
  );
  setComposer(tune, "");
  assert.doesNotMatch(tune.abc, /^C:/m);
});

test("avancement : degrés, anciens « en cours », et retour à zéro une fois appris", () => {
  const tune = { learn: true, wip: true };
  assert.equal(getProgress(tune), 1);
  setProgress(tune, 3);
  assert.deepEqual([getProgress(tune), tune.wip], [3, true]);
  assert.equal(describeProgress(tune), "🌳 Presque su");
  markLearned(tune, 2);
  assert.deepEqual(tune, { learn: false, wip: false, lvl: 2 });
  assert.deepEqual(listTitles({ wip: "1" }, "learn"), ["Morrison's"]);
  assert.deepEqual(listTitles({ wip: "2" }, "learn"), []);
});

test("ailleurs que dans Mes morceaux, rien n'est mis de côté", () => {
  const tunes = [{ title: "A", learn: true }, { title: "B", draft: true }, { title: "C" }];
  const listTitles = (tab) =>
    filterTunes(tunes, DEFAULT_FILTERS, tab, TOOLS).map(({ title }) => title);
  assert.deepEqual(listTitles("kelly"), ["A", "B", "C"]);
  assert.deepEqual(listTitles("cat"), ["C"]);
});
