/** Remplaçants d'un groupe : ce qu'ils reçoivent, et surtout ce qu'ils ne reçoivent pas. */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";

provide({ translation: { language: "fr", translate: (text) => text } });

const band = "../../src/js/features/band";
const { buildConcertCopy, markAsGone } = await import(`${band}/substitutes/concert-copy.js`);
const { writeCallMessage } = await import(`${band}/substitutes/call-message.js`);
const substitutes = await import(`${band}/substitutes/substitutes.js`);
const { toConcert } = await import(`${band}/agenda/options.js`);
const { computeShares, listMusicians } = await import(`${band}/accounts/expenses.js`);
const concerts = await import("../../src/js/features/guest-concerts/concerts.js");

const createBand = () => ({
  name: "Test",
  ev: [
    { id: "e1", ty: "c", d: "2027-05-01", h: "20:30", ti: "Fest", lieu: "Salle", ct: "SECRET" },
    { id: "e2", ty: "c", d: "2027-06-01", ti: "SECRET" },
  ],
  polls: [
    {
      id: "p1",
      opt: 1,
      lieu: "Bar",
      o: [{ id: "d1", d: "2027-07-01" }],
      v: { Léa: { d1: 0 }, Bob: { d1: 2 } },
    },
  ],
  mus: [{ id: "Paul", sub: 1, uid: "u9" }, { id: "Zoé" }],
  rt: [{ id: "t1", title: "Reel A", rhythm: "reel", key: "D", abc: "X:1", by: "SECRET" }],
  zs: [
    {
      id: "z1",
      name: "Ouverture",
      it: [{ id: "i1", tid: "t1" }],
      nt: "Doucement",
      au: [{ id: "a", u: "https://example.org/a.mp3", n: "Répé" }],
      by: "SECRET",
    },
  ],
  songs: [{ id: "s1", title: "Chanson", notes: "SECRET" }],
  sls: [
    {
      id: "l1",
      name: "Setlist",
      ev: "e1",
      hist: ["SECRET"],
      props: [{ msg: "SECRET" }],
      items: [
        { uid: "x0", k: "t", title: "Partie 1" },
        { uid: "x1", k: "z", z: "z1" },
        { uid: "x2", k: "m", tid: "t1" },
        { uid: "x3", k: "c", sid: "s1", title: "Chanson", who: "Zoé" },
      ],
    },
    { id: "l2", name: "SECRET", ev: "e2", items: [] },
  ],
  fr: [{ id: "f", w: "Zoé", c: 5000, n: "SECRET" }],
  ctc: [{ id: "SECRET" }],
  cpt: [{ id: "SECRET" }],
});
const packSong = (song) => ({ ...song });
const copyOf = (data, id) => buildConcertCopy(data, substitutes.findTarget(data, id), packSong);

test("un remplaçant ne reçoit que son concert : ni argent, ni contact, ni autre date", () => {
  const copy = copyOf(createBand(), "e1");
  assert.ok(!JSON.stringify(copy).includes("SECRET"));
  assert.deepEqual(Object.keys(copy).sort(), ["band", "ev", "sls", "v"]);
  assert.equal(copy.sls.length, 1);
});

test("il reçoit la setlist dans l'ordre, avec morceaux, notes et enregistrements", () => {
  const [{ it: items }] = copyOf(createBand(), "e1").sls;
  assert.deepEqual(
    items.map(({ t: title }) => title),
    ["Partie 1", "Ouverture", "Reel A", "Chanson"],
  );
  const [, set, , song] = items;
  assert.equal(set.tu[0].abc, "X:1");
  assert.equal(set.nt, "Doucement");
  assert.deepEqual(set.l, [{ u: "https://example.org/a.mp3", n: "Répé" }]);
  assert.equal(song.who, "Zoé");
  assert.equal(song.so.title, "Chanson");
});

test("une date supprimée est annoncée, sans perdre ce qui était connu", () => {
  const data = createBand();
  const copy = copyOf(data, "e1");
  data.ev = [];
  assert.equal(substitutes.findTarget(data, "e1"), null);
  assert.deepEqual(markAsGone(copy), { ...copy, gone: 1 });
});

test("l'appel fait sur une option continue quand le concert est validé", () => {
  const data = createBand();
  const target = substitutes.findTarget(data, "d1");
  assert.deepEqual(target.absent, ["Léa"]);
  assert.equal(target.event.opt, 1);
  substitutes.noteCall(target, "Luc");
  substitutes.noteCall(target, "Luc");
  const [option] = data.polls;
  data.ev.push(toConcert(option, option.o[0]));
  option.done = "d1";
  const validated = substitutes.findTarget(data, "d1");
  assert.equal(validated.event.opt, undefined);
  const rows = [{ event_id: "d1", guest_pseudo: "Paul", status: "yes" }, { event_id: "e1" }];
  const calls = substitutes.listCalls(validated, rows);
  assert.equal(substitutes.describeCalls(calls), "Paul ✅, Luc ⏳");
});

test("un remplaçant ne compte pas dans les frais", () => {
  const data = createBand();
  assert.deepEqual(listMusicians(data, ["Bob", "Paul"]), ["Bob", "Zoé"]);
  const names = computeShares(data, listMusicians(data, ["Bob"])).map(({ n: name }) => name);
  assert.deepEqual(names, ["Bob", "Zoé"]);
});

test("message : setlist recopiée seulement pour quelqu'un sans compte", () => {
  const copy = copyOf(createBand(), "e1");
  const parts = { copy, day: "samedi 1 mai", replaced: ["Léa"] };
  const text = writeCallMessage(parts);
  assert.match(text, /remplacer Léa pour le concert du samedi 1 mai/);
  assert.match(text, /1\. Ouverture : Reel A\n {4}🎧 https:\/\/example\.org\/a\.mp3\n2\. Reel A/);
  const online = writeCallMessage({ ...parts, address: "https://example.org/" });
  assert.doesNotMatch(online, /Ouverture/);
});

test("concerts reçus : à répondre, à venir et joués", () => {
  const create = (id, d, status, gone) => ({ id, status, data: { ev: { d }, gone } });
  const list = [
    create("b", "2027-02-01", "yes"),
    create("a", "2027-01-05", "invited"),
    create("c", "2026-12-01", "yes"),
    create("d", "2026-12-02", "invited"),
    create("e", "2027-03-01", "invited", 1),
  ];
  const today = "2027-01-01";
  const { upcoming, past } = concerts.sortConcerts(list, today);
  assert.deepEqual(
    upcoming.map(({ id }) => id),
    ["a", "b", "e"],
  );
  assert.deepEqual(
    past.map(({ id }) => id),
    ["c"],
  );
  assert.deepEqual(
    list.filter((concert) => concerts.isWaiting(concert, today)).map(({ id }) => id),
    ["a"],
  );
});

test("remplaçant : sans grille du set, celles de ses morceaux à la suite", () => {
  const withSheets = createBand();
  const [set] = withSheets.zs;
  set.it[0].gs = [
    { id: "u2", by: "Zoé", g: { e: [{ id: "b", k: "s", m: [["G"]] }] } },
    { id: "u1", by: "Paul", g: { e: [{ id: "a", k: "s", m: [["D"]] }] } },
  ];
  withSheets.sls[0].items = [{ k: "z", z: "z1", uid: "x" }];
  const copy = () => buildConcertCopy(withSheets, { event: withSheets.ev[0] }, (song) => song);
  const sheet = copy().sls[0].it[0].g;
  assert.deepEqual(
    sheet.e.map(({ tx, m }) => tx || m),
    ["Reel A", [["D"]]],
  );
  set.g = { e: [{ id: "g", k: "n", tx: "Commune" }] };
  assert.deepEqual(copy().sls[0].it[0].g, set.g);
});
