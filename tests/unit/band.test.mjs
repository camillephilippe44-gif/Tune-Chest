/** Espace Groupe : agenda, sondages, sets, morceaux en commun (src/js/features/band/). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import { setAccount } from "../../src/js/services/account.js";
import { savePseudo } from "../../src/js/services/members.js";

// Ce que les autres écrans prêtent au Groupe, en version simple.
provide({
  translation: { language: "fr", translate: (text) => text },
  getMyId: () => "u1",
  sharedDocuments: {
    copyTune: ({ title, rhythm, key }) => ({ id: "x", title, rhythm, key, grid: undefined }),
  },
  grids: { isFilled: (grid) => Boolean(grid?.m?.some((bar) => bar?.length)) },
});
globalThis.fetch = async () => ({ ok: true, status: 201, text: async () => "" });
setAccount({ at: "jeton", uid: "u1", exp: Date.now() + 3600e3 });
await savePseudo("Alice");

const band = "../../src/js/features/band";
const { answerEvent, listAnswers, listEvents } = await import(`${band}/agenda/events.js`);
const { cleanDates, countVotes, suggestNextDate, vote } = await import(`${band}/agenda/polls.js`);
const { writeCalendarFile } = await import(`${band}/agenda/calendar-file.js`);
const { describeNotes, findLatestNotes } = await import(`${band}/agenda/notes.js`);
const { convertArrangements } = await import(`${band}/repertoire/arrangements.js`);
const { findCommonTunes } = await import(`${band}/repertoire/common.js`);
const keys = await import(`${band}/repertoire/keys.js`);
const sets = await import(`${band}/repertoire/sets.js`);
const { renameSetItem } = await import(`${band}/set-page/tune-options.js`);

const createBand = () => ({
  rt: [
    { id: "t1", title: "The Butterfly", rhythm: "slip jig", key: "E min" },
    { id: "t2", title: "Drowsy Maggie", rhythm: "reel", key: "E dor", pk: ["D maj", "E dor"] },
  ],
  zs: [],
  rs: [],
  songs: [],
});

test("les dates à venir vont de la plus proche à la plus lointaine", () => {
  const events = [{ d: "2026-03-01" }, { d: "2026-02-01", h: "21:00" }, { d: "2026-02-01" }];
  const { upcoming, past } = listEvents(events, "2026-02-15");
  assert.deepEqual(upcoming, [{ d: "2026-03-01" }]);
  assert.deepEqual(past, [{ d: "2026-02-01", h: "21:00" }, { d: "2026-02-01" }]);
});

test("répondre deux fois la même chose retire la réponse", () => {
  const event = {};
  answerEvent(event, "Alice", 1);
  answerEvent(event, "Bob", 0);
  assert.deepEqual(listAnswers(event), { coming: ["Alice"], absent: ["Bob"] });
  answerEvent(event, "Alice", 1);
  assert.deepEqual(listAnswers(event).coming, []);
});

test("sondage : votes et meilleure date", () => {
  const poll = {};
  vote(poll, "Alice", "d1", 2);
  vote(poll, "Bob", "d1", 1);
  vote(poll, "Bob", "d2", 0);
  assert.deepEqual(countVotes(poll, "d1"), { yes: ["Alice"], maybe: ["Bob"], no: [], score: 3 });
  vote(poll, "Alice", "d1", 2);
  assert.deepEqual(Object.keys(poll.v), ["Bob"]);
});

test("sondage : dates vides retirées, dernier jour gardé pour une résidence", () => {
  const dates = [
    { id: 1, d: "2026-07-01", h: "", d2: "2026-07-05" },
    { id: 2, d: "", h: "20:00", d2: "" },
  ];
  assert.deepEqual(cleanDates(dates, "s"), [{ id: 1, d: "2026-07-01", d2: "2026-07-05" }]);
  assert.deepEqual(cleanDates(dates, "r"), [{ id: 1, d: "2026-07-01" }]);
  assert.equal(suggestNextDate({ d: "2026-12-28", h: "20:00" }).d, "2027-01-04");
});

test("notes : les éléments qui n'existent plus sont oubliés", () => {
  const group = createBand();
  const notes = { it: { "m:t1": "r", "m:parti": "r", "m:t2": "w" }, r: "le tempo" };
  assert.equal(describeNotes(group, notes, "r"), "🎶 The Butterfly · le tempo");
  const events = [{ d: "2026-01-01", nt: 1 }, { d: "2026-01-08", nt: 1 }, { d: "2026-01-09" }];
  assert.equal(findLatestNotes(events, "2026-01-10").d, "2026-01-08");
});

test("tonalités et durées", () => {
  assert.equal(keys.shortenKeys("D maj / B min"), "D / Bm");
  assert.equal(keys.joinKeys(["D maj", "?", "D maj", undefined]), "D maj");
  assert.equal(keys.formatDuration(245), "4:05");
  assert.equal(keys.formatDuration(0), "");
  assert.equal(keys.toSeconds("4", "75"), 299);
});

test("rythme d'un set : celui de ses morceaux, ou medley", () => {
  const group = createBand();
  const set = { it: [{ id: 1, tid: "t2" }] };
  assert.equal(sets.getSetRhythm(group, set), "reel");
  assert.equal(sets.describeSetKeys(group, set), "E dor / D");
  set.it.push({ id: 2, ti: "Sans partition", rh: "single reel" });
  assert.equal(sets.getSetRhythm(group, set), "reel");
  set.it.push({ id: 3, tid: "t1" });
  assert.equal(sets.getSetRhythm(group, set), "medley");
  assert.equal(sets.getSetRhythm(group, { ...set, rh: "jig" }), "jig");
  assert.equal(sets.getSetRhythm(group, {}), "?");
});

test("un morceau retiré du répertoire reste dans les sets, avec son titre", () => {
  const group = createBand();
  group.zs.push({ it: [{ id: 1, tid: "t1" }] });
  sets.detachTune(group, group.rt[0]);
  assert.deepEqual(group.zs[0].it, [{ id: 1, ti: "The Butterfly", key: "E min", rh: "slip jig" }]);
});

test("un autre nom dans un set ne change pas le répertoire", () => {
  const group = createBand();
  const set = {
    id: "z1",
    it: [
      { id: 1, tid: "t1" },
      { id: 2, ti: "Compo 2" },
    ],
  };
  group.zs.push(set);
  renameSetItem(set.it[0], group.rt[0], "Le papillon");
  renameSetItem(set.it[1], undefined, "Compo 1");
  assert.equal(sets.getSetName(group, set), "Le papillon / Compo 1");
  assert.equal(sets.findBandSet([group], "z1").tunes[0].title, "Le papillon");
  assert.equal(group.rt[0].title, "The Butterfly");
  renameSetItem(set.it[0], group.rt[0], "");
  assert.equal(sets.getSetName(group, set), "The Butterfly / Compo 1");
});

test("un titre déjà au répertoire n'est pas ajouté deux fois", () => {
  const group = createBand();
  assert.equal(sets.addBandTune(group, { title: "the butterfly" }).id, "t1");
  const added = sets.addBandTune(group, { title: "Cooley's" });
  assert.deepEqual([group.rt.length, added.by, "grid" in added], [3, "Alice", false]);
});

test("morceaux en commun : les plus connus d'abord, avec une partition si possible", () => {
  const tune = (title, abc) => ({ title, abc });
  const musicians = [
    { pseudo: "Alice", tunes: [tune("B"), tune("A")] },
    { pseudo: "Bob", tunes: [tune("A", "X:1"), tune("B"), tune("C")] },
    { pseudo: "Chloé", tunes: [tune("B")] },
  ];
  const found = findCommonTunes(musicians, 2, ({ title }) => title);
  assert.deepEqual(
    found.map(({ tune: { title }, pseudos }) => `${title} ${pseudos.length}`),
    ["B 3", "A 2"],
  );
  assert.equal(found[1].tune.abc, "X:1");
});

test("une ancienne suite arrangée devient un set, une seule fois", () => {
  const group = createBand();
  const grid = { m: [["Em"], []], capo: 2, rep: [3] };
  group.rs.push({
    id: "9",
    name: "Suite",
    st: [
      { id: "a", k: "i", b: 4 },
      { id: "b", k: "t", tid: "t1", grid },
      { id: "c", k: "t", tid: "t1", grid, nt: "plus vite" },
    ],
  });
  assert.equal(convertArrangements(group), 1);
  assert.equal(convertArrangements(group), 0);
  const [set] = group.zs;
  assert.equal(set.id, "z9");
  assert.deepEqual(set.it, [{ id: "zb", tid: "t1", ti: "The Butterfly" }]);
  assert.equal(set.nt, "Intro (4 mes.) → The Butterfly ×2\nThe Butterfly · tour 2 : plus vite");
  assert.deepEqual(set.g.e, [
    { id: "zhb", k: "h", tx: "The Butterfly · tour 1" },
    { id: "zs0b", k: "s", m: [["Dm"], ["%"]], rp: 3 },
  ]);
});

test("agenda du téléphone : titre, horaires, lieu et infos de la date", () => {
  const event = {
    id: "e1",
    ty: "r",
    d: "2027-01-31",
    h: "23:00",
    ti: "Avant, le concert",
    lieu: "Chez Paul ; 3 rue du Port",
    info: `Amplis\nProgramme ${"é".repeat(60)}`,
  };
  const file = writeCalendarFile(event, "Les Gars");
  const lines = file.split("\r\n");
  assert.ok(lines.includes("SUMMARY:Répétition · Avant\\, le concert (Les Gars)"));
  assert.ok(lines.includes("DTSTART:20270131T230000"));
  assert.ok(lines.includes("DTEND:20270201T010000"));
  assert.ok(lines.includes("LOCATION:Chez Paul \\; 3 rue du Port"));
  assert.ok(lines.every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(file.replaceAll("\r\n ", "").includes(`Amplis\\nProgramme ${"é".repeat(60)}`));
});

test("agenda du téléphone : sans heure, la date prend la journée", () => {
  const file = writeCalendarFile({ id: "e2", ty: "c", d: "2027-02-28" }, "");
  assert.match(file, /DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301/);
  assert.match(file, /SUMMARY:Concert\r\n/);
});

const options = await import(`${band}/agenda/options.js`);

test("une option validée devient un concert, avec les réponses de chacun", () => {
  const votes = { A: { d1: 2 }, B: { d1: 0, d2: 2 }, C: { d1: 1 } };
  const option = { opt: 1, by: "A", ti: "Fest-noz", lieu: "Salle", ct: "c1", v: votes };
  assert.deepEqual(options.toConcert(option, { id: "d1", d: "2027-05-01" }), {
    id: "d1",
    ty: "c",
    d: "2027-05-01",
    h: "20:30",
    ti: "Fest-noz",
    lieu: "Salle",
    ct: "c1",
    rsvp: { A: 1, B: 0 },
  });
  assert.deepEqual(options.listUnsure(option, "d1", ["A", "B", "C", "D"]), ["B", "C", "D"]);
});

test("l'auteur valide l'option, ou un autre membre s'il est parti", () => {
  assert.equal(options.canValidate({ by: "A" }, "A", ["A", "B"]), true);
  assert.equal(options.canValidate({ by: "A" }, "B", ["A", "B"]), false);
  assert.equal(options.canValidate({ by: "A" }, "B", ["B"]), true);
});

test("changer une date d'une option oublie les réponses données pour l'ancienne", () => {
  const before = [
    { id: "d1", d: "2027-05-01" },
    { id: "d2", d: "2027-05-08" },
  ];
  const after = [{ id: "d1", d: "2027-05-02" }, before[1], { id: "d3", d: "2027-05-15" }];
  const ids = options.renewChangedDates(after, before, () => "new").map(({ id }) => id);
  assert.deepEqual(ids, ["new", "d2", "d3"]);
});

const google = await import(`${band}/agenda/google-calendars.js`);

test("les agendas Google de chacun s'ouvrent ensemble, au jour choisi", () => {
  const mus = [
    { id: "Ana", gc: "ana@exemple.fr" },
    { id: "Bob" },
    { id: "Cléo", gc: "x#y@group.calendar.google.com" },
  ];
  const calendars = google.listCalendars({ mus });
  assert.deepEqual(google.listWithoutCalendar({ mus }, ["Ana", "Bob", "Cléo"]), ["Bob"]);
  const page = new URL(google.toCalendarsLink(calendars, "2027-05-01", "Europe/Paris"));
  assert.equal(page.host, "calendar.google.com");
  assert.deepEqual(page.searchParams.getAll("src"), [mus[0].gc, mus[2].gc]);
  assert.equal(page.searchParams.get("dates"), "20270501/20270501");
  assert.equal(google.isCalendarAddress("mon agenda"), false);
});

test("un fichier de sets complète le répertoire sans rien remplacer ni répéter", async () => {
  const { completeBand, readBandFile } = await import("../../src/js/features/band/band-file.js");
  const file = {
    band: {
      name: "Essai",
      rt: [
        { id: "f1", title: "The Kesh", abc: "nouveau" },
        { id: "f2", title: "Tam Lin", abc: "abc" },
      ],
      zs: [
        {
          id: "s1",
          name: "1",
          it: [
            { id: "a", tid: "f1", ti: "The Kesh" },
            { id: "b", tid: "f2", ti: "Tam Lin" },
            { id: "c", ti: "Inconnu" },
            { id: "d", tid: "absent", ti: "Perdu" },
          ],
        },
      ],
    },
  };
  const received = readBandFile(file, "ana");
  const band = {
    name: "Mon groupe",
    songs: [],
    zs: [],
    rt: [{ id: "g1", title: "Kesh, The", abc: "ancien" }],
  };
  assert.equal(completeBand(band, received), 2);
  assert.equal(completeBand(band, received), 0);
  assert.deepEqual(
    band.rt.map(({ id, abc }) => [id, abc]),
    [
      ["g1", "ancien"],
      ["f2", "abc"],
    ],
  );
  assert.deepEqual(
    band.zs[0].it.map(({ tid }) => tid),
    ["g1", "f2", undefined, undefined],
  );
  assert.equal(band.zs[0].by, "ana");
});
