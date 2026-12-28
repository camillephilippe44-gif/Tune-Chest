/** Chant principal et chœurs (src/js/shared/singers.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { listSingers, readSingers, toggleSinger } from "../../src/js/shared/singers.js";

test("plusieurs chanteurs dans un texte, l'ancien chanteur seul compris", () => {
  assert.deepEqual(readSingers("Rémi"), ["Rémi"]);
  assert.deepEqual(readSingers("Cam, Rémi et Tom"), ["Cam", "Rémi", "Tom"]);
  assert.deepEqual(readSingers(undefined), []);
});

test("toucher un prénom l'ajoute, puis le retire", () => {
  assert.equal(toggleSinger("", "Cam"), "Cam");
  assert.equal(toggleSinger("Cam", "Rémi"), "Cam, Rémi");
  assert.equal(toggleSinger("Cam, Rémi", "Cam"), "Rémi");
});

test("prénoms proposés : musiciens et chanteurs déjà notés, sans doublon", () => {
  const songs = [{ lead: "Rémi, Zoé" }, { bv: "Cam" }, {}];
  assert.deepEqual(listSingers(["Cam", "Rémi"], songs), ["Cam", "Rémi", "Zoé"]);
});
