/** Corrections proposées sur la grille d'un autre (src/js/shared/sheet-proposals.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { copyData } from "../../src/js/shared/lists.js";
import { GROUP, SONG_FIELD } from "../../src/js/shared/member-sheets.js";
import { mergeChanges } from "../../src/js/shared/merge.js";
import {
  adoptProposal,
  canDecide,
  dropProposal,
  isUnchanged,
  listCorrections,
  listProposals,
  startProposal,
} from "../../src/js/shared/sheet-proposals.js";

const ME = { id: "moi", by: "Moi" };
const createSong = () => ({
  id: "c1",
  gb: { id: "tom", by: "Tom" },
  zg: { e: [{ id: "x", k: "s", m: [["Am"], ["G"], ["D"]] }] },
});
const propose = (song) => startProposal(song, GROUP, ME, SONG_FIELD);

test("rien ne change chez l'auteur avant qu'il accepte ; les autres ne voient que l'envoyée", () => {
  const song = createSong();
  const proposal = propose(song);
  assert.ok(isUnchanged(proposal));
  proposal.g.e[0].m[1] = ["C"];
  assert.ok(!isUnchanged(proposal));
  assert.deepEqual(song.zg.e[0].m[1], ["G"]);
  assert.deepEqual(listCorrections(proposal), [{ elementId: "x", barIndex: 1 }]);
  assert.equal(propose(song), proposal);
  assert.equal(listProposals(song, "tom", SONG_FIELD).length, 0);
  assert.equal(listProposals(song, "moi", SONG_FIELD).length, 1);
  proposal.at = "2026-12-30T10:00:00Z";
  assert.equal(listProposals(song, "tom", SONG_FIELD).length, 1);
});

test("l'auteur décide ; s'il est inconnu, tous sauf celui qui propose", () => {
  const song = createSong();
  const proposal = propose(song);
  const listDeciders = () => ["tom", "zoe", "moi"].filter((id) => canDecide(song, proposal, id));
  assert.deepEqual(listDeciders(), ["tom"]);
  delete song.gb;
  assert.deepEqual(listDeciders(), ["tom", "zoe"]);
});

test("acceptée : la correction entre, et ce que l'auteur a ajouté entre-temps reste", () => {
  const song = createSong();
  const proposal = propose(song);
  proposal.g.e[0].m[1] = ["C"];
  song.zg.e.push({ id: "fin", k: "h", tx: "Fin" });
  adoptProposal(song, proposal, SONG_FIELD);
  assert.deepEqual(song.zg.e[0].m, [["Am"], ["C"], ["D"]]);
  assert.equal(song.zg.e[1].tx, "Fin");
  assert.equal(song.gb.id, "tom");
  assert.equal("gp" in song, false);
});

test("refusée, ou grille disparue : plus rien à montrer", () => {
  const song = createSong();
  const proposal = propose(song);
  delete song.zg;
  assert.deepEqual(listProposals(song, "moi", SONG_FIELD), []);
  adoptProposal(song, proposal, SONG_FIELD);
  assert.equal(song.zg, undefined);
  dropProposal(song, proposal);
  assert.equal("gp" in song, false);
});

test("deux propositions en même temps se retrouvent après la synchro", () => {
  const base = createSong();
  const [here, there] = [copyData(base), copyData(base)];
  propose(here).g.e[0].m[0] = ["Em"];
  startProposal(there, GROUP, { id: "zoe", by: "Zoé" }, SONG_FIELD).g.e[0].m[2] = ["A"];
  const { gp: proposals } = mergeChanges(base, here, there);
  assert.deepEqual(proposals.map(({ u }) => u).sort(), ["moi", "zoe"]);
});
