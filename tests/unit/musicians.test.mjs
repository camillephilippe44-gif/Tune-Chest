/** Musiciens : classement de la liste, filtres d'un catalogue, infos reprises d'un autre musicien. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_FILTERS,
  filterTunes,
  groupTunes,
  isSearching,
  sortTunes,
} from "../../src/js/features/musicians/catalogue/filters.js";
import {
  applyInfoChanges,
  listInfoChanges,
} from "../../src/js/features/musicians/importing/info-changes.js";
import { buildSections } from "../../src/js/features/musicians/sections.js";
import { arrangeSubscriptions } from "../../src/js/features/musicians/subscriptions/arrange.js";
import { findSets, linkTunes } from "../../src/js/features/musicians/subscriptions/find-sets.js";
import { getFirstLetter } from "../../src/js/shared/letter-bar/letters.js";

const NOW = Date.parse("2026-12-23T10:00:00");
const DAY = 864e5;

const MUSICIANS = [
  { user_id: "moi", pseudo: "Zed" },
  { user_id: "a", pseudo: "élodie", instruments: ["Flûte", "Banjo"], name: "Martin" },
  { user_id: "b", pseudo: "Bob", instruments: ["banjo"], name: "" },
  { user_id: "c", pseudo: "7 à la maison", instruments: [], name: "Abel" },
];
const OPTIONS = {
  myId: "moi",
  isFriend: ({ user_id: userId }) => ["f1", "b"].includes(userId),
  recallsFriends: true,
  getInstruments: ({ instruments }) => instruments || [],
  getLastName: ({ name }) => name || "",
};
const describe = (sections) =>
  sections.map(({ title, letter, musicians }) => [
    title || "",
    letter || "",
    musicians.map(({ user_id: userId }) => userId).join(" "),
  ]);

test("première lettre d'un nom, sans accent ; # pour le reste", () => {
  assert.deepEqual(["élodie", " Bob", "7 à la maison", ""].map(getFirstLetter), [
    "E",
    "B",
    "#",
    "#",
  ]);
});

test("par pseudo : moi d'abord, puis une partie par lettre", () => {
  assert.deepEqual(describe(buildSections(MUSICIANS, { ...OPTIONS, order: "" })), [
    ["", "", "moi"],
    ["#", "#", "c"],
    ["B", "B", "b"],
    ["E", "E", "a"],
  ]);
});

test("dans une longue liste, les amis sont rappelés en haut", () => {
  const many = Array.from({ length: 15 }, (_, index) => ({
    user_id: `f${index}`,
    pseudo: `Ami ${index}`,
  }));
  const titles = describe(buildSections(many, { ...OPTIONS, order: "" })).map(([title]) => title);
  assert.deepEqual(titles, ["🤝 Mes amis · 1", "👥 Tous les musiciens · 15", "A"]);
});

test("par nom : ceux qui ne l'ont pas donné sont à la fin", () => {
  assert.deepEqual(describe(buildSections(MUSICIANS, { ...OPTIONS, order: "n" })), [
    ["A", "A", "c"],
    ["M", "M", "a"],
    ["Nom non renseigné · 2", "", "moi b"],
  ]);
});

test("par instrument : un musicien peut apparaître deux fois", () => {
  assert.deepEqual(describe(buildSections(MUSICIANS, { ...OPTIONS, order: "i" })), [
    ["Banjo · 2", "B", "a b"],
    ["Flûte · 1", "F", "a"],
    ["Instrument non précisé · 2", "#", "moi c"],
  ]);
});

const TUNES = [
  { title: "Banshee", rhythm: "reel", key: "G maj", bars: 32, lvl: 3, added: NOW - 40 * DAY },
  { title: "Kesh", rhythm: "jig", key: "G maj", bars: 16, fin: 1, sty: "Clare, Kerry" },
  { title: "Air", key: "D maj", comp: "Zoé", added: NOW, lvl: 1 },
];
const TOOLS = {
  matchesQuery: (title, query) => title.toLowerCase().includes(query),
  isKnown: ({ title }) => title === "Kesh",
  now: NOW,
};
const listTitles = (filters) =>
  filterTunes(TUNES, { ...DEFAULT_FILTERS, ...filters }, TOOLS).map(({ title }) => title);

test("filtres du catalogue d'un musicien", () => {
  assert.deepEqual(listTitles({}), ["Banshee", "Kesh", "Air"]);
  assert.deepEqual(listTitles({ shared: "com" }), ["Kesh"]);
  assert.deepEqual(listTitles({ shared: "new", query: "a" }), ["Banshee", "Air"]);
  assert.deepEqual(listTitles({ rhythm: "?" }), ["Air"]);
  assert.deepEqual(listTitles({ style: "Kerry" }), ["Kesh"]);
  assert.deepEqual(listTitles({ level: "0" }), ["Kesh"]);
  assert.deepEqual(listTitles({ added: "7" }), ["Air"]);
  assert.equal(isSearching(DEFAULT_FILTERS), false);
  assert.equal(isSearching({ ...DEFAULT_FILTERS, key: "G maj" }), true);
});

test("groupes et tri", () => {
  const tools = {
    ...TOOLS,
    rankRhythm: (rhythm) => ["reel", "jig", "?"].indexOf(rhythm),
    describeLevel: (level) => "♪".repeat(level),
  };
  const listLabels = (groupBy) => groupTunes(TUNES, groupBy, tools).map(({ label }) => label);
  assert.deepEqual(listLabels("rhythm"), ["reel", "jig", "?"]);
  assert.deepEqual(listLabels("lvl"), ["♪♪♪", "♪", "Pas de niveau"]);
  assert.deepEqual(listLabels("bars"), ["16 mesures", "32 mesures", "Mesures inconnues"]);
  assert.deepEqual(listLabels(""), ["Tous les morceaux"]);
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  const sorted = sortTunes(TUNES, "lvl", byTitle).map(({ title }) => title);
  assert.deepEqual(sorted, ["Banshee", "Air", "Kesh"]);
});

test("infos d'un autre musicien : seulement ce qui est nouveau, sans rien effacer", () => {
  const mine = { comp: "Zoé", sty: "Clare", hist: "Mon histoire", pop: 2 };
  const theirs = { comp: "Zoé", sty: "Clare, Kerry", hist: "La sienne ", pop: 2, diff: 1 };
  const ids = listInfoChanges(theirs, mine).map(({ id }) => id);
  assert.deepEqual(ids, ["sty", "diff", "hist"]);
  applyInfoChanges(theirs, mine, ["sty", "hist"], "Bob");
  assert.deepEqual(mine, {
    comp: "Zoé",
    sty: "Clare, Kerry",
    hist: "Mon histoire\n\n— Bob : La sienne",
    pop: 2,
  });
  assert.deepEqual(
    listInfoChanges(theirs, mine).map(({ id }) => id),
    ["diff"],
  );
});

test("contributeurs : du plus grand nombre au plus petit, à égalité le même rang", async () => {
  const { rankContributors } = await import("../../src/js/features/musicians/contributors.js");
  const musicians = [
    { user_id: "a", corrected: 2 },
    { user_id: "b", corrected: null },
    { user_id: "c", corrected: 5 },
    { user_id: "d", corrected: 5 },
  ];
  assert.deepEqual(
    rankContributors(musicians).map(({ musician, rank }) => [musician.user_id, rank]),
    [
      ["c", 0],
      ["d", 0],
      ["a", 2],
    ],
  );
});

test("suites en commun : les mêmes morceaux, quel que soit leur ordre", async () => {
  const { describeTitles } =
    await import("../../src/js/features/musicians/catalogue/set-titles.js");
  const mine = [
    { id: 1, title: "The Kesh" },
    { id: 2, title: "Banshee" },
  ];
  const theirs = [
    { id: "a", title: "Banshee" },
    { id: "b", title: "Kesh" },
  ];
  assert.equal(describeTitles([1, 2], mine), describeTitles(["a", "b"], theirs));
  assert.notEqual(describeTitles([1], mine), describeTitles(["a", "b"], theirs));
  assert.notEqual(describeTitles([1, 9], mine), describeTitles([1], mine));
});

test("abonnement : suites reliées à leurs morceaux, par ordre alphabétique", () => {
  const entries = linkTunes({
    tunes: [{ id: "1", title: "The Banshee" }],
    sets: [
      { name: "Suite 10", ids: ["1", "9"] },
      { name: "Suite 2", ids: [1] },
    ],
  });
  assert.deepEqual(
    entries.map(({ set, tunes }) => [set.name, ...tunes.map((tune) => tune?.title)]),
    [
      ["Suite 2", "The Banshee"],
      ["Suite 10", "The Banshee", undefined],
    ],
  );
  assert.deepEqual(linkTunes({}), []);
});

test("abonnement : recherche par nom de suite ou par morceau", () => {
  const entries = linkTunes({
    tunes: [{ id: "1", title: "The Banshee" }],
    sets: [
      { name: "Bal", ids: ["1"] },
      { name: "Session", ids: ["9"] },
    ],
  });
  const search = (text) =>
    findSets(entries, text, (value) => value.toLowerCase()).map(({ set }) => set.name);
  assert.deepEqual(search("BANSH"), ["Bal"]);
  assert.deepEqual(search("sess"), ["Session"]);
  assert.deepEqual(search(""), ["Bal", "Session"]);
});

test("abonnements : par ordre alphabétique, derniers consultés rappelés dans une longue liste", () => {
  const arrange = (subscriptions, search = "") =>
    arrangeSubscriptions(subscriptions, {
      search,
      recentIds: ["m3", "parti"],
      normalize: (text) => text.toLowerCase(),
      getFullName: (id) => (id === "m2" ? "Yann Martin" : ""),
    }).map(({ title, musicians }) => [title, musicians.map(({ name }) => name).join(" ")]);
  const some = ["Zoé", "élodie", "Bob"].map((name, index) => ({ id: `m${index + 1}`, name }));
  assert.deepEqual(arrange(some), [["", "Bob élodie Zoé"]]);
  assert.deepEqual(arrange(some, "martin"), [["", "élodie"]]);
  assert.deepEqual(arrange(some, "xyz"), []);
  const many = [...some, ...Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, name: `n${i}` }))];
  assert.deepEqual(arrange(many)[0], ["Derniers consultés", "Bob"]);
  assert.equal(arrange(many)[1][0], "Tous");
});
