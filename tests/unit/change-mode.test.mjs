/** Changer le mode d'un morceau : notes, accords et armure. */
import assert from "node:assert/strict";
import test from "node:test";
import { createChordChange } from "../../src/js/shared/music/change-chords.js";
import { transposeAbc } from "../../src/js/shared/music/transpose-abc.js";

const writeTune = (key, music) => `X:1\nT:Essai\nL:1/8\nK:${key}\n${music}`;
const change = (key, music, goal) => transposeAbc(writeTune(key, music), goal).abc;

test("la dorien devient la mineur : le fa dièse et l'accord de ré suivent l'armure", () => {
  assert.equal(
    change("Ador", '"Am"Aefg|"D"^fdAF|', { mode: "min" }),
    writeTune("Amin", '"Am"Aefg|"Dm"fdAF|'),
  );
});

test("une note étrangère à la gamme garde sa hauteur", () => {
  assert.equal(change("D", "D=c^G|", { mode: "mix" }), writeTune("Dmix", "Dc^G|"));
  assert.equal(change("Amin", "A^G|", { mode: "maj" }), writeTune("A", "AG|"));
});

test("note et mode en même temps", () => {
  const goal = { tonic: "E", mode: "dor" };
  assert.equal(change("D", '"D"DFA "A7"c|', goal), writeTune("Edor", '"Em"EGB "Bm7"d|'));
});

test("une partie dans une autre tonalité garde son mode", () => {
  const music = "D2|[K:G]G2|[K:D]F2|";
  assert.equal(change("D", music, { mode: "min" }), writeTune("Dmin", "D2|[K:G]G2|[K:Dmin]F2|"));
});

test("l'armure reste lisible : ré bémol mineur s'écrit do dièse mineur", () => {
  assert.equal(change("Db", "DF|", { mode: "min" }), writeTune("C#min", "CE|"));
});

test("les accords gardent leur degré, jamais d'accord diminué", () => {
  const toMajor = createChordChange("A dor", "A maj");
  assert.deepEqual(["Am", "G", "D7", "G/B", "C>"].map(toMajor), ["A", "E", "D", "E/B", "C#m>"]);
  const toMinor = createChordChange("A maj", "D min");
  assert.deepEqual(["A", "E7", "F", "%", "NC"].map(toMinor), ["Dm", "Am7", "Bb", "%", "NC"]);
});
