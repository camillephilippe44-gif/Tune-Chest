/** Bases de morceaux : données de The Session, recherche et disques (src/js/features/databases/). */
import assert from "node:assert/strict";
import test from "node:test";
import { deflateRawSync } from "node:zlib";
import { normalizeTitle } from "../../src/js/core/tunes/titles.js";

const load = (path) => import(`../../src/js/features/databases/${path}`);
const records = await load("the-session/records.js");
const { searchRecords } = await load("search/engine.js");
const albums = await load("discs/albums.js");
const { findPlace, listDistinctDiscs } = await load("discs/place-on-disc.js");
const { countNeighbours } = await load("neighbour-counts.js");
const { unzipTexts } = await load("import/unzip.js");

const row = (id, setting, name, extra = {}) => ({
  tune_id: String(id),
  setting_id: String(setting),
  name,
  type: "reel",
  meter: "4/4",
  mode: "Dmajor",
  abc: `|:abc${setting}:|`,
  ...extra,
});

test("les versions d'un morceau sont réunies, la plus ancienne en premier", () => {
  const [tune] = records.createTuneRecords([row(1, 12, "Tam Lin"), row(1, 5, "Tam Lin")]);
  assert.equal(tune.k, "thesession.org|1");
  assert.match(tune.abc, /^X:1\nT:Tam Lin\nR:reel\nM:4\/4\nL:1\/8\nK:Dmajor\n\|:abc5:\|$/);
  assert.deepEqual(
    tune.alts.map(({ sid }) => sid),
    [12],
  );
});

test("autres noms et popularité rejoignent la bonne fiche, sans doublon", () => {
  const list = records.createTuneRecords([row(1, 1, "Tam Lin"), row(2, 2, "Kesh")]);
  const alias = (name) => ({ tune_id: "1", alias: name });
  records.addAliases(list, ["Howling Wind", "Howling Wind", "Tam Lin"].map(alias));
  records.addPopularity(list, [{ tune_id: "2", tunebooks: "300" }]);
  assert.deepEqual(list[0].al, ["Howling Wind"]);
  assert.deepEqual(list[0].an, ["howlingwind"]);
  assert.equal(list[1].tb, 300);
});

const record = (title, extra = {}) => ({
  k: title,
  src: "thesession.org",
  title,
  n: normalizeTitle(title),
  rhythm: "reel",
  key: "D maj",
  abc: `K:D\n${title}`,
  ...extra,
});

test("la recherche va du titre exact à l'autre nom", () => {
  const found = searchRecords(
    [
      record("Wail of Kesh"),
      record("Other", { al: ["Kesh"], an: ["kesh"] }),
      record("Kesh Jig"),
      record("Kesh"),
      record("Tam Lin"),
    ],
    "kesh",
  );
  assert.deepEqual(
    found.map(({ title }) => title),
    ["Kesh", "Other", "Kesh Jig", "Wail of Kesh"],
  );
});

test("même titre et même rythme : une seule fiche, The Session devant", () => {
  const [tune, ...others] = searchRecords(
    [record("Kesh", { src: "👥 Aoife", abc: "abc" }), record("Kesh"), record("Kesh", { k: 3 })],
    "kesh",
  );
  assert.equal(others.length, 0);
  assert.equal(tune.src, "thesession.org");
  assert.deepEqual(
    tune.alts.map(({ from }) => from),
    ["👥 Aoife"],
  );
});

test("une partition identique n'est pas répétée, quel que soit l'ordre", () => {
  const same = record("Kesh", { src: "👥 Aoife", abc: "X:1\nK:D\n|:abc|def:|" });
  const session = record("Kesh", { abc: "X:1\nK:D\n|:abc | def:|" });
  const withChords = { ...same, abc: 'X:1\nK:D\n%keys: D maj\n|:"D"abc|"G"def:|' };
  for (const list of [
    [same, session],
    [session, same],
    [withChords, session],
  ]) {
    assert.equal(searchRecords(list, "kesh")[0].alts, undefined);
  }
  const other = { ...same, abc: "X:1\nK:D\n|:abc|dfe:|" };
  assert.equal(searchRecords([other, session], "kesh")[0].alts.length, 1);
});

test("sans titre, il faut un filtre", () => {
  const list = [record("Kesh"), record("Tam Lin", { rhythm: "jig" })];
  assert.deepEqual(searchRecords(list, ""), []);
  const accepts = ({ rhythm }) => rhythm === "jig";
  assert.equal(searchRecords(list, "", { accepts })[0].title, "Tam Lin");
});

const disc = (track, number, tune, id, recording = "Fire") => ({
  artist: "Dervish",
  recording,
  track,
  number,
  tune,
  tune_id: id,
});
const discRecords = records.createDiscRecords([
  disc("2", "1", "Kesh", "4"),
  disc("1", "2", "Tam Lin", "6"),
  disc("1", "1", "Cooley's", "1"),
  disc("3", "1", "A Song", ""),
  disc("1", "1", "Cooley's", "1"),
]);

test("les pistes d'un disque sont dans l'ordre, chansons comprises", () => {
  const { albums: found, hasOrder } = albums.groupByAlbum(discRecords);
  assert.equal(hasOrder, true);
  const tracks = [...albums.groupTracks([...found.values()][0].tracks)];
  assert.deepEqual(
    tracks.map(([number, tunes]) => [number, ...tunes.map(({ name }) => name)]),
    [
      ["1", "Cooley's", "Tam Lin"],
      ["2", "Kesh"],
      ["3", "A Song"],
    ],
  );
});

test("les voisins sont les morceaux des mêmes pistes", () => {
  const { albums: found } = albums.groupByAlbum(discRecords);
  const discs = [{ artist: "Dervish", title: "Fire", number: "1" }];
  const counts = countNeighbours("1", [...discs, ...discs], found);
  assert.deepEqual([...counts], [["6", { count: 1, name: "Tam Lin" }]]);
});

/** Archive minimale : l'en-tête de chaque fichier, son contenu, puis la liste. */
function zip(files) {
  const parts = [];
  const list = [];
  let offset = 0;
  for (const [name, text, isPlain] of files) {
    const content = isPlain ? Buffer.from(text) : deflateRawSync(text);
    const header = Buffer.alloc(30);
    header.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(isPlain ? 0 : 8, 10);
    entry.writeUInt32LE(content.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    parts.push(header, Buffer.from(name), content);
    list.push(entry, Buffer.from(name));
    offset += 30 + name.length + content.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, ...list, end])).buffer;
}

test("une archive rend le texte des fichiers choisis", async () => {
  const archive = zip([
    ["a.abc", "X:1"],
    ["lisez.txt", "non"],
    ["b.abc", "X:2", true],
  ]);
  const texts = await unzipTexts(archive, (name) => name.endsWith(".abc"));
  assert.deepEqual(texts, ["X:1", "X:2"]);
  await assert.rejects(unzipTexts(new ArrayBuffer(40), () => true));
});

test("place d'un morceau sur un disque", () => {
  const track = (tuneId, position, number = "3") => ({ tuneId, position, number, name: tuneId });
  const tracks = [track("c", 3), track("a", 1), track("b", 2), track("d", 1, "4")];
  const getName = ({ name }) => name.toUpperCase();
  assert.deepEqual(findPlace(tracks, "b", "3", getName), {
    names: ["A", "B", "C"],
    rank: 2,
    isOrdered: true,
  });
  assert.equal(findPlace(tracks, "d", "4", getName), null, "seul sur sa piste");
  assert.equal(findPlace(tracks, "a", "", getName), null, "piste inconnue");
  const unordered = [track("a", 0), track("b", 0)];
  assert.equal(findPlace(unordered, "a", "3", getName).isOrdered, false);
});

test("un même disque n'est montré qu'une fois par piste", () => {
  const disc = { artist: "Lúnasa", title: "Sé", number: "2" };
  const discs = [disc, { ...disc }, { ...disc, number: "5" }, { ...disc, artist: "Altan" }];
  const shown = listDistinctDiscs(discs).map(({ artist, number }) => `${artist} ${number}`);
  assert.deepEqual(shown, ["Altan 2", "Lúnasa 2", "Lúnasa 5"]);
});

test("deux airs du même nom restent deux morceaux", () => {
  const list = [
    record("Essai", { tid: 1, k: "1" }),
    record("Essai", { tid: 2, k: "2", key: "E dor" }),
  ];
  assert.deepEqual(
    searchRecords(list, "essai").map(({ tid }) => tid),
    [1, 2],
  );
});

test("la tonalité d'une autre version suffit : elle passe devant", () => {
  const other = { abc: "K:Edor\nEB", key: "E dor" };
  const list = [
    record("Essai", { tid: 1, alts: [other] }),
    record("Essai", { tid: 2, key: "E dor" }),
  ];
  const isWantedKey = (key) => key === "E dor";
  const found = searchRecords(list, "essai", { isWantedKey });
  assert.deepEqual(
    found.map(({ tid }) => tid),
    [2, 1],
  );
  assert.equal(found[1].abc, other.abc);
  assert.equal(found[1].alts[0].key, "D maj");
  assert.deepEqual(searchRecords(list, "", { isWantedKey: (key) => key === "F maj" }), []);
});
