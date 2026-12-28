/** Instruments qui se jouent avec un capo (src/js/shared/capo/capo-instruments.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  findInstrumentCodes,
  listInstruments,
} from "../../src/js/shared/instruments/instruments.js";
import { usesCapo } from "../../src/js/shared/capo/capo-instruments.js";

test("les cordes pincées à manche prennent un capo", () => {
  const names = ["Guitare", "mandoline", "Mandole", "mandol", "banjo ténor", "Bouzouki", "ukulélé"];
  for (const name of names) assert.equal(usesCapo(name), true, name);
});

test("archets, vents, claviers, percussions et chant n'en prennent pas", () => {
  const names = ["Violon", "fiddle", "Alto", "violoncelle", "Contrebasse", "Flûte", "tin whistle"]
    .concat(["uilleann pipes", "Uillean pipes", "cornemuse", "bodhrán", "Bodhran", "Accordéon"])
    .concat(["concertina", "harpe", "piano", "percussions", "chant", "V", "violon, flûte, chant"]);
  for (const name of names) assert.equal(usesCapo(name), false, name);
});

test("un seul instrument à capo suffit, et le doute laisse le capo", () => {
  const texts = ["violon, guitare", "chant et bouzouki", "Flûte / G", "violon guitare", "", "kora"];
  for (const text of [...texts, undefined]) assert.equal(usesCapo(text), true, text);
});

test("instruments proposés : ceux du musicien, sinon tous", () => {
  assert.deepEqual(findInstrumentCodes("violon, guitare DADGAD, chant"), ["V", "G"]);
  assert.deepEqual(findInstrumentCodes("Mandoline et Bouzouki"), ["M", "B"]);
  assert.deepEqual(findInstrumentCodes("violoncelle"), ["Vc"]);
  assert.deepEqual(findInstrumentCodes("flûte / G"), ["G", "F"]);
  assert.deepEqual(findInstrumentCodes("chant"), []);
  const codes = (list) => list.map(({ value }) => value);
  assert.deepEqual(codes(listInstruments("B", ["M", "G"])), ["M", "G", "B"]);
  assert.ok(listInstruments("").length > 10);
});
