import assert from "node:assert/strict";
import { test } from "node:test";
import { writeShortName } from "../../src/js/features/band/short-names.js";

const name = (id, first, last) => ({ id, first, last });
const writeAll = (people) => people.map((person) => writeShortName(person, people));

test("le prénom suffit quand il est seul ; sans prénom, le pseudo reste", () => {
  assert.deepEqual(writeAll([name("cam44", "Camille", "Durand"), name("bodhran")]), [
    "Camille",
    "bodhran",
  ]);
});

test("même prénom : la première lettre du nom, puis les suivantes s'il le faut", () => {
  const people = [
    name("m1", "Marie", "Dupont"),
    name("m2", "marie", "daniel"),
    name("m3", "Marie", "Leroy"),
  ];
  assert.deepEqual(writeAll(people), ["Marie Du.", "marie Da.", "Marie L."]);
});

test("accents, nom contenu dans un autre, nom inconnu", () => {
  assert.deepEqual(writeAll([name("a", "Rémi", "Le"), name("b", "Remi", "Leroy")]), [
    "Rémi Le",
    "Remi Ler.",
  ]);
  assert.deepEqual(writeAll([name("a", "Rémi", ""), name("b", "Rémi", "Leroy")]), [
    "Rémi",
    "Rémi L.",
  ]);
  assert.deepEqual(writeAll([name("Tom"), name("tom35", "Tom", "Petit")]), ["Tom", "Tom P."]);
});

test("mêmes prénom et nom, ou noms inconnus : le pseudo les distingue", () => {
  assert.deepEqual(writeAll([name("a", "Zoé", "Roy"), name("b", "Zoé", "Roy")]), [
    "Zoé (a)",
    "Zoé (b)",
  ]);
  assert.deepEqual(writeAll([name("a", "Zoé"), name("b", "Zoé")]), ["Zoé (a)", "Zoé (b)"]);
});
