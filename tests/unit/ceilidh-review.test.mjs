/** Parcours d'un programme partagé : envoi, réponses, propositions, validation. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import {
  KNOWN,
  LEARNING,
  UNKNOWN,
  getOwnAnswer,
  setOwnAnswer,
} from "../../src/js/features/ceilidh/model/knowledge.js";
import {
  acceptProposal,
  addProposal,
  canDecide,
  countAnswers,
  getNews,
  listDoubts,
  listProposals,
  markSent,
  markTold,
  mustPropose,
  removeProposal,
  reopen,
  validate,
} from "../../src/js/features/ceilidh/model/review.js";
import { fillPool } from "../../src/js/features/shared-documents/pool.js";
import { copyData } from "../../src/js/shared/lists.js";
import { mergeChanges } from "../../src/js/shared/merge.js";

const TUNES = ["Vent", "Pont", "Lande"].map((title, index) => ({
  id: String(index + 1),
  title,
  rhythm: "reel",
  bars: 32,
  abc: "X:1",
}));

function prepare(isCreator) {
  app.findTune = (id) => TUNES.find((tune) => tune.id === String(id));
  const items = [
    { id: "1", k: 2 },
    { id: "2", k: 2 },
  ];
  return {
    name: "Bal",
    sh: { id: "s", own: isCreator },
    sets: [{ uid: "a", name: "S", figs: [{ uid: "f", r: "reel", bars: 128, items }] }],
  };
}
const propose = (program, pseudo, replaced = 0) => {
  const [figure] = program.sets[0].figs;
  const item = { id: "3", k: 2 };
  addProposal(program, { figure, replaced: figure.items[replaced], item, pseudo });
};

test("un invité propose seulement une fois le programme envoyé", () => {
  const guest = prepare(false);
  assert.equal(mustPropose(guest), false);
  markSent(guest);
  assert.equal(mustPropose(guest), true);
  const creator = prepare(true);
  markSent(creator);
  assert.equal(mustPropose(creator), false);
  assert.equal(canDecide({ sets: [] }), true);
});

test("une proposition ne change rien avant d'être acceptée", () => {
  const program = prepare(true);
  propose(program, "zoe");
  const ids = () => program.sets[0].figs[0].items.map(({ id }) => id);
  assert.deepEqual(ids(), ["1", "2"]);
  assert.equal(getOwnAnswer(program, "3", "zoe"), KNOWN);
  const [{ id, place }] = listProposals(program);
  assert.equal(place.number, 1);
  assert.equal(acceptProposal(program, id), true);
  assert.deepEqual(ids(), ["3", "2"]);
  assert.deepEqual(listProposals(program), []);
});

test("le même musicien change sa proposition ; un morceau parti ne se remplace plus", () => {
  const program = prepare(true);
  propose(program, "zoe");
  propose(program, "zoe");
  propose(program, "leo");
  const proposals = listProposals(program);
  assert.equal(proposals.length, 2);
  assert.equal(acceptProposal(program, proposals[0].id), true);
  assert.equal(listProposals(program)[0].place, null);
  assert.equal(acceptProposal(program, proposals[1].id), false);
  removeProposal(program, proposals[1].id);
  assert.deepEqual(program.props, {});
});

test("deux propositions faites en même temps sont gardées", () => {
  const base = prepare(true);
  const here = copyData(base);
  const there = copyData(base);
  propose(here, "zoe");
  propose(there, "leo", 1);
  assert.equal(listProposals(mergeChanges(base, here, there)).length, 2);
});

test("un morceau proposé voyage avec le programme", () => {
  const program = prepare(true);
  propose(program, "zoe");
  const findTune = (id) => TUNES.find((tune) => tune.id === id);
  fillPool(program, { findTune });
  assert.deepEqual(Object.keys(program.pool.t), ["1", "2", "3"]);
});

test("le créateur est prévenu quand tout est répondu, puis de ce qui change", () => {
  const program = prepare(false);
  markSent(program);
  assert.equal(getNews(program, "zoe"), null);
  setOwnAnswer(program, "1", "zoe", KNOWN);
  setOwnAnswer(program, "2", "zoe", UNKNOWN);
  assert.equal(countAnswers(program, "zoe").waiting, 0);
  assert.equal(getNews(program, "zoe"), "first");
  markTold(program, "zoe");
  assert.equal(getNews(program, "zoe"), null);
  setOwnAnswer(program, "2", "zoe", LEARNING);
  assert.equal(getNews(program, "zoe"), "again");
  assert.equal(getNews(program, ""), null);
});

test("les morceaux pas connus sont listés avec les musiciens", () => {
  const program = prepare(true);
  setOwnAnswer(program, "2", "zoe", UNKNOWN);
  setOwnAnswer(program, "2", "leo", UNKNOWN);
  assert.deepEqual(
    listDoubts(program).map(({ tune, names }) => [tune.title, names]),
    [["Pont", ["zoe", "leo"]]],
  );
});

test("validé, rouvert, renvoyé", () => {
  const program = prepare(true);
  markSent(program);
  validate(program);
  assert.ok(program.ok);
  reopen(program);
  assert.equal(program.ok, undefined);
  validate(program);
  markSent(program);
  assert.equal(program.ok, undefined);
});

test("après le céilí, un morceau appris est connu, sauf avis contraire", () => {
  const program = prepare(true);
  setOwnAnswer(program, "1", "zoe", LEARNING);
  program.day = "2999-01-01";
  assert.equal(getOwnAnswer(program, "1", "zoe"), LEARNING);
  program.day = "2020-01-01";
  assert.equal(getOwnAnswer(program, "1", "zoe"), KNOWN);
  setOwnAnswer(program, "1", "zoe", UNKNOWN);
  assert.equal(getOwnAnswer(program, "1", "zoe"), UNKNOWN);
});
