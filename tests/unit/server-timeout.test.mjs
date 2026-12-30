/** Appels au serveur : un réseau trop faible se dit comme une absence de réseau. */
import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { describeError, requestAnonymously } = await import("../../src/js/services/server.js");

test("chaque appel a une durée limite", async () => {
  let signal;
  globalThis.fetch = async (address, options) => {
    ({ signal } = options);
    return { ok: true, text: async () => "[]" };
  };
  await requestAnonymously("/essai");
  assert.ok(signal instanceof AbortSignal);
});

test("une attente trop longue s'explique simplement", () => {
  const error = new DOMException("signal timed out", "TimeoutError");
  assert.equal(describeError(error), "Pas de connexion internet.");
});
