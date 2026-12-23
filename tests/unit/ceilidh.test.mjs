/** Programmes de céilí : remplir une figure, mesures (src/js/features/ceilidh/model/). */
import assert from "node:assert/strict";
import test from "node:test";
import { chooseTunes } from "../../src/js/features/ceilidh/model/fill-figure.js";
import { KNOWN_SETS, RHYTHMS } from "../../src/js/features/ceilidh/model/known-sets.js";

/** Hasard qui donne toujours la même suite de nombres. */
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}
const TUNES = [
  { id: "a", bars: 32 },
  { id: "b", bars: 32 },
  { id: "c", bars: 48 },
  { id: "d", bars: 24 },
];
const countBars = (items) =>
  items.reduce((total, { id, k }) => total + TUNES.find((tune) => tune.id === id).bars * k, 0);

test("les morceaux choisis tombent juste, sans doublon", () => {
  for (let seed = 1; seed < 50; seed++) {
    const { items, gap } = chooseTunes(192, TUNES, createRandom(seed));
    assert.equal(gap, 0);
    assert.equal(countBars(items), 192);
    assert.equal(new Set(items.map(({ id }) => id)).size, items.length);
  }
});

test("une figure longue a au moins deux morceaux, une courte peut n'en avoir qu'un", () => {
  assert.ok(chooseTunes(128, TUNES, createRandom(3)).items.length >= 2);
  assert.equal(chooseTunes(48, [{ id: "d", bars: 24 }]).items.length, 1);
});

test("quand rien ne tombe juste, l'écart est annoncé ; sans morceau, rien", () => {
  assert.equal(chooseTunes(40, [{ id: "a", bars: 32 }]).gap, 8);
  assert.equal(chooseTunes(128, []), null);
});

test("chaque set connu a des figures complètes, dans un rythme proposé", () => {
  for (const { name, figures } of KNOWN_SETS) {
    assert.ok(name && figures.length);
    for (const { rhythm, bars } of figures) {
      assert.ok(RHYTHMS.includes(rhythm), `${name} : ${rhythm}`);
      assert.ok(bars > 0);
    }
  }
});
