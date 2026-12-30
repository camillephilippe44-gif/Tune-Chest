/** Rangement des enregistrements : session, cours, groupe (src/js/features/recorder/place-of.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import { getPlace, getPlaceName, listPlaces } from "../../src/js/features/recorder/place-of.js";

provide({ listBands: () => [{ id: "b1", name: "Trio" }] });

test("le rangement choisi passe avant le contexte", () => {
  assert.equal(getPlace({ sp: "b1", ctx: "session" }), "b1");
  assert.equal(getPlace({ ctx: "session" }), "s");
  assert.equal(getPlace({ ctx: "cours" }), "e");
  assert.equal(getPlace({ ctx: "concert" }), "");
});

test("« non rangé », choisi exprès, reste non rangé", () => {
  assert.equal(getPlace({ sp: "", ctx: "session" }), "");
});

test("les noms, même pour un groupe quitté", () => {
  assert.equal(getPlaceName("b1"), "Trio");
  assert.equal(getPlaceName("parti"), "Ancien groupe");
  const values = (current) => listPlaces(current).map(({ value }) => value);
  assert.deepEqual(values("b1"), ["", "s", "b1", "e"]);
  assert.deepEqual(values("parti"), ["", "s", "b1", "e", "parti"]);
});
