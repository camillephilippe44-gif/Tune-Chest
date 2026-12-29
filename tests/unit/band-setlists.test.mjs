/** Setlists d'un groupe : versions, propositions, et travail de deux musiciens en même temps. */
import assert from "node:assert/strict";
import test from "node:test";
import { compareItems } from "../../src/js/features/band/setlists/compare.js";
import {
  adoptProposal,
  applyProposal,
  closeProposal,
  createSetlist,
  DISMISSED,
  linkToEvent,
  listOpenProposals,
  pickForEvent,
  recordEdit,
  restoreVersion,
  sendProposal,
  sortSetlists,
  startProposal,
  takeContent,
  updateLinkedSetlists,
} from "../../src/js/features/band/setlists/versions.js";
import { fillBandPool } from "../../src/js/features/shared-documents/pool.js";
import { isSameData, mergeChanges } from "../../src/js/shared/merge.js";

const copy = (value) => JSON.parse(JSON.stringify(value));
const createItems = (titles) =>
  [...titles].map((title) => ({ k: "c", title, uid: title.toLowerCase() }));
const createTest = (titles) => createSetlist({ name: "Bal", items: createItems(titles) }, "Sam");
const read = ({ items }) => items.map(({ title }) => title).join("");
const reorder = (target, titles) => {
  target.items = [...titles].map(
    (title) => target.items.find((item) => item.title === title) || createItems(title)[0],
  );
};

test("une proposition ne change rien avant d'être adoptée, et l'ancienne version reste", () => {
  const setlist = createTest("ABCD");
  const proposal = startProposal(setlist, "Lou");
  reorder(proposal, "ACDE");
  assert.equal(read(setlist), "ABCD");
  assert.equal(listOpenProposals(setlist).length, 0, "brouillon : pas encore visible");
  sendProposal(proposal, "Plus vif");
  assert.equal(listOpenProposals(setlist).length, 1);

  adoptProposal(setlist, proposal, "Alix");
  assert.equal(read(setlist), "ACDE");
  assert.equal(listOpenProposals(setlist).length, 0);
  assert.equal(read(setlist.hist[0].c), "ABCD");
  restoreVersion(setlist, setlist.hist[0], "Sam");
  assert.equal(read(setlist), "ABCD");
  assert.equal(read(setlist.hist[1].c), "ACDE");
});

test("deux propositions adoptées l'une après l'autre gardent toutes deux leurs changements", () => {
  const setlist = createTest("ABCD");
  const first = startProposal(setlist, "Lou");
  const second = startProposal(setlist, "Alix");
  reorder(first, "DABC");
  reorder(second, "ABXCD");
  second.items[0].txt = "doucement";
  adoptProposal(setlist, first, "Sam");
  assert.equal(read(applyProposal(setlist, second)), "DABXC");
  adoptProposal(setlist, second, "Sam");
  assert.equal(setlist.items[1].txt, "doucement");
});

test("une proposition écartée ne change pas la setlist", () => {
  const setlist = createTest("AB");
  const proposal = startProposal(setlist, "Lou");
  reorder(proposal, "BA");
  sendProposal(proposal, "");
  closeProposal(setlist, proposal, DISMISSED, "Sam");
  assert.equal(read(setlist), "AB");
  assert.equal(listOpenProposals(setlist).length, 0);
});

test("en préparation, la version d'avant est gardée une fois par séance de travail", () => {
  const setlist = createTest("AB");
  const before = takeContent(setlist);
  assert.equal(recordEdit(setlist, before, "Sam"), false);
  reorder(setlist, "BA");
  assert.equal(recordEdit(setlist, before, "Sam"), true);
  const middle = takeContent(setlist);
  reorder(setlist, "BAC");
  recordEdit(setlist, middle, "Sam");
  assert.equal(setlist.hist.length, 1);
  assert.equal(read(setlist.hist[0].c), "AB");
  const last = takeContent(setlist);
  reorder(setlist, "C");
  recordEdit(setlist, last, "Lou");
  assert.deepEqual(
    setlist.hist.map(({ c: content }) => read(content)),
    ["AB", "BAC"],
  );
  assert.equal(setlist.mod.by, "Lou");
});

test("montre ce qui est ajouté, retiré, déplacé ou modifié", () => {
  const before = createItems("ABCD");
  const after = copy([before[0], before[2], createItems("E")[0], before[3], before[0]].slice(0, 4));
  after[3].txt = "fort";
  const describe = (a, b) =>
    compareItems(a, b).map(({ item, status }) => `${item.title}:${status}`);
  assert.deepEqual(describe(before, after), [
    "A:same",
    "B:removed",
    "C:same",
    "E:added",
    "D:changed",
  ]);
  const moved = [before[1], before[2], before[3], before[0]];
  assert.deepEqual(describe(before, moved), ["B:same", "C:same", "D:same", "A:moved"]);
});

test("deux musiciens en même temps : l'ordre de l'un et l'ajout de l'autre sont gardés", () => {
  const base = { sls: [createTest("ABCD")] };
  const sam = copy(base);
  const lou = copy(base);
  reorder(sam.sls[0], "DCBA");
  reorder(lou.sls[0], "ABXCD");
  assert.equal(read(mergeChanges(base, lou, sam).sls[0]), "DCBXA");
  assert.equal(read(mergeChanges(base, sam, lou).sls[0]), "DCBXA");
});

test("l'ordre des clés, changé par le serveur, n'est pas une modification", () => {
  assert.equal(isSameData({ a: 1, b: { c: [1], d: 2 } }, { b: { d: 2, c: [1] }, a: 1 }), true);
  assert.equal(isSameData({ a: 1, b: undefined }, { a: 1 }), true);
  assert.equal(isSameData([1, 2], [2, 1]), false);
  assert.equal(isSameData({ a: null }, { a: {} }), false);
  assert.equal(isSameData([1], { 0: 1 }), false);
});

test("la setlist suit la date et le lieu de son concert", () => {
  const setlist = createTest("A");
  linkToEvent(setlist, { id: "e1", d: "2027-01-02", lieu: "Nantes" });
  updateLinkedSetlists({ sls: [setlist] }, { id: "e1", d: "2027-02-03" });
  assert.deepEqual([setlist.date, setlist.lieu], ["2027-02-03", ""]);
});

test("range les setlists : à venir ou sans date, puis passées", () => {
  const { upcoming, past } = sortSetlists(
    [
      { name: "sans date" },
      { name: "hier", date: "2027-01-01" },
      { name: "loin", date: "2027-05-01" },
      { name: "bientôt", date: "2027-01-03" },
    ],
    "2027-01-02",
  );
  assert.deepEqual(
    upcoming.map(({ name }) => name),
    ["bientôt", "loin", "sans date"],
  );
  assert.deepEqual(
    past.map(({ name }) => name),
    ["hier"],
  );
});

test("les morceaux d'une version ou d'une proposition voyagent avec le groupe", () => {
  const tune = (id) => ({ k: "m", tid: id, uid: `x${id}` });
  const setlist = createSetlist({ name: "Bal", items: [tune("1")] }, "Sam");
  const proposal = startProposal(setlist, "Lou");
  proposal.items.push(tune("2"));
  const band = { sls: [setlist] };
  const catalog = { findTune: (id) => ({ id, title: `T${id}` }), findSet() {}, findSong() {} };
  fillBandPool(band, [], catalog);
  assert.deepEqual(Object.keys(band.pool.t), ["1", "2"]);
});

test("setlist choisie depuis un concert : reliée si elle est libre, copiée si elle est déjà prise", () => {
  const [first, second] = [
    { id: "e1", d: "2027-01-08", lieu: "Pub" },
    { id: "e2", d: "2027-02-08", lieu: "Salle" },
  ];
  const setlist = createSetlist({ name: "Bal", items: [{ k: "z", z: "z1" }] }, "Tom");
  const band = { ev: [first, second], sls: [setlist] };
  assert.equal(pickForEvent(band, setlist, first, "Tom"), setlist);
  assert.deepEqual([setlist.ev, setlist.date, setlist.lieu], ["e1", "2027-01-08", "Pub"]);
  const copy = pickForEvent(band, setlist, second, "Tom");
  assert.notEqual(copy.id, setlist.id);
  assert.deepEqual([setlist.ev, copy.ev, copy.items.length], ["e1", "e2", 1]);
  assert.equal(band.sls.length, 2);
  setlist.ev = "supprimée";
  assert.equal(pickForEvent(band, setlist, second, "Tom"), setlist);
});
