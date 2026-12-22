/** Amis : lecture des demandes du serveur (src/js/features/friends/relations.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRelations,
  FRIEND,
  REFUSED_BY_ME,
  REQUEST_RECEIVED,
  REQUEST_SENT,
} from "../../src/js/features/friends/relations.js";

const request = (from, to, status) => ({
  from_user: from,
  to_user: to,
  status,
  from_pseudo: `pseudo ${from}`,
  created_at: "2026-01-01",
});
const statusOf = (requests) => buildRelations(requests, "moi").lui?.status;

test("reconnaît chaque situation", () => {
  assert.equal(statusOf([request("lui", "moi", "accepted")]), FRIEND);
  assert.equal(statusOf([request("moi", "lui", "pending")]), REQUEST_SENT);
  assert.equal(statusOf([request("lui", "moi", "pending")]), REQUEST_RECEIVED);
  assert.equal(statusOf([request("lui", "moi", "refused")]), REFUSED_BY_ME);
  assert.equal(statusOf([request("eux", "elle", "accepted")]), undefined);
});

test("un refus de l'autre ne se voit pas : la demande reste « envoyée »", () => {
  assert.equal(statusOf([request("moi", "lui", "refused")]), REQUEST_SENT);
});

test("avec deux demandes croisées, l'amitié l'emporte", () => {
  const accepted = request("lui", "moi", "accepted");
  const pending = request("moi", "lui", "pending");
  assert.equal(statusOf([accepted, pending]), FRIEND);
  assert.equal(statusOf([pending, accepted]), FRIEND);
});

test("garde le pseudo de celui qui demande", () => {
  const relations = buildRelations([request("lui", "moi", "pending")], "moi");
  assert.equal(relations.lui.pseudo, "pseudo lui");
});
