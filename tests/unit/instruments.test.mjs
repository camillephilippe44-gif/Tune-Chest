/** Instruments d'une setlist, capo personnel, qui présente, et barre de volume. */
import assert from "node:assert/strict";
import test from "node:test";
import { lowerKeys } from "../../src/js/features/band/repertoire/keys.js";
import { findOwners } from "../../src/js/features/free-sheet/set-capos.js";
import { changeMyCapo, changeMySet, getMyCapo } from "../../src/js/services/my-sets.js";
import { toMeterPercent } from "../../src/js/shared/audio/sound-meter.js";
import { describeCapos, describeKey } from "../../src/js/shared/capo/capos.js";
import {
  countChanges,
  followInstruments,
  readInstruments,
  writeInstruments,
} from "../../src/js/shared/instruments/instruments.js";
import { describeWho } from "../../src/js/shared/set-presenter.js";

test("lit les instruments écrits en lettres, et laisse le texte libre", () => {
  assert.deepEqual(readInstruments("G-M / G"), [["G", "M"], ["G"]]);
  assert.equal(readInstruments("flûte, guitare DADGAD"), null);
  assert.equal(readInstruments(""), null);
  assert.equal(writeInstruments([{ codes: ["G", "M"] }, { codes: ["G"] }]), "G-M / G");
});

test("compte les changements entre les titres et pendant un titre", () => {
  // Un titre sans instruments (pause) ne fait rien changer.
  const followed = followInstruments(["M/G", "G-M/G", "", "M/G", "M/B"]);
  assert.equal(followed[0][0].isChange, false);
  assert.equal(followed[1][0].isChange, true);
  assert.equal(followed[2], null);
  assert.equal(followed[3][0].isChange, false);
  assert.equal(followed[4][1].isChange, true);
  assert.equal(countChanges(followed), 3);
});

test("la tonalité suit le capo", () => {
  assert.equal(lowerKeys("E min / A maj", 2), "Dm / G");
  assert.equal(lowerKeys("F#m", 2), "Em");
  assert.equal(lowerKeys("Edor", 2), "Ddor");
  assert.equal(lowerKeys("E maj", 0), "E");
});

test("annonce un titre enchaîné, avec ou sans prénom", () => {
  assert.equal(describeWho({ en: 1, who: "Rémi" }), "↳ Enchaîner + Rémi");
  assert.equal(describeWho({ en: 1 }), "↳ Enchaîner");
  assert.equal(describeWho({}), "");
});

test("la barre de volume bouge avec le son faible d'un téléphone", () => {
  assert.equal(toMeterPercent(0), 0);
  assert.equal(toMeterPercent(1), 100);
  assert.ok(toMeterPercent(0.01) > 40);
  assert.ok(toMeterPercent(0.0015) < 15);
});

const PARTS = [
  { id: "a", title: "Twins' Favorite", key: "Ddor", capo: 2, heardKey: "Edor" },
  { id: "b", title: "Gullies Jig", key: "Emix", capo: 0, heardKey: "Emix" },
];

test("un capo par morceau ; l'ancien capo du set vaut pour tous jusqu'au premier changement", () => {
  changeMySet("z", "capo", 2);
  assert.equal(getMyCapo("z", "a"), 2);
  changeMyCapo("z", ["a", "b"], "b", 0);
  assert.equal(getMyCapo("z", "a"), 2);
  assert.equal(getMyCapo("z", "b"), 0);
  changeMyCapo("z", ["a", "b"], "a", 4);
  assert.equal(getMyCapo("z", "a"), 4);
});

test("dit les capos d'un set", () => {
  assert.equal(describeCapos(PARTS), "Twins' Favorite : capo 2");
  assert.equal(describeCapos([PARTS[0], PARTS[0]]), "Capo 2");
  assert.equal(describeCapos([PARTS[1]]), "");
  assert.equal(describeKey(PARTS[0]), "Ddor · capo 2");
});

test("dans la grille d'un set, retrouve le morceau de chaque mesure par son titre", () => {
  const [bars, title, others] = [
    { id: "1", k: "s", m: [] },
    { id: "2", k: "h", tx: "The Gullies jig (x2)" },
    { id: "3", k: "s", m: [] },
  ];
  const owners = findOwners(PARTS, [bars, title, others]);
  assert.equal(owners.get("1").id, "a");
  assert.equal(owners.get("3").id, "b");
  assert.equal(findOwners(PARTS, [bars, others]), null);
});
