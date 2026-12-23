/** Fusion à trois de la synchro et du travail à plusieurs. M(base, cet appareil, serveur). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeChanges as M } from "../../src/js/shared/merge.js";

test("identiques ou un seul côté modifié", () => {
  assert.deepEqual(M({ a: 1 }, { a: 2 }, { a: 2 }), { a: 2 });
  assert.deepEqual(M({ a: 1 }, { a: 1 }, { a: 3 }), { a: 3 });
  assert.deepEqual(M({ a: 1 }, { a: 2 }, { a: 1 }), { a: 2 });
});

test("objets : chaque clé fusionnée séparément", () => {
  assert.deepEqual(M({ a: 1, b: 2 }, { a: 1, b: 3 }, { a: 5, b: 2 }), { a: 5, b: 3 });
});

test("conflit sur une même valeur : cet appareil gagne", () => {
  assert.deepEqual(M({ a: 1 }, { a: 2 }, { a: 3 }), { a: 2 });
});

test("clé supprimée d'un côté, inchangée de l'autre : supprimée ; modifiée de l'autre : gardée", () => {
  assert.deepEqual(M({ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 2 }), { a: 1 });
  assert.deepEqual(M({ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 3 }), { a: 1, b: 3 });
});

test("listes à identifiants : ajouts des deux côtés réunis", () => {
  assert.deepEqual(
    M(
      [{ id: 1, t: "x" }],
      [
        { id: 1, t: "x" },
        { id: 2, t: "y" },
      ],
      [
        { id: 1, t: "x" },
        { id: 3, t: "z" },
      ],
    ),
    [
      { id: 1, t: "x" },
      { id: 2, t: "y" },
      { id: 3, t: "z" },
    ],
  );
});

test("listes à identifiants : suppression respectée, sauf si l'autre côté a modifié l'élément", () => {
  assert.deepEqual(
    M(
      [
        { id: 1, t: "x" },
        { id: 2, t: "y" },
      ],
      [{ id: 1, t: "x" }],
      [
        { id: 1, t: "x" },
        { id: 2, t: "y" },
      ],
    ),
    [{ id: 1, t: "x" }],
  );
  assert.deepEqual(
    M(
      [
        { id: 1, t: "x" },
        { id: 2, t: "y" },
      ],
      [{ id: 1, t: "x" }],
      [
        { id: 1, t: "x" },
        { id: 2, t: "Y" },
      ],
    ),
    [
      { id: 1, t: "x" },
      { id: 2, t: "Y" },
    ],
  );
});

test("un morceau modifié sur deux appareils : champs différents fusionnés", () => {
  assert.deepEqual(
    M(
      { tunes: [{ id: 1, title: "A", n: 1 }] },
      { tunes: [{ id: 1, title: "B", n: 1 }] },
      { tunes: [{ id: 1, title: "A", n: 2 }] },
    ),
    { tunes: [{ id: 1, title: "B", n: 2 }] },
  );
});

test("listes de textes : ajouts et retraits des deux côtés", () => {
  assert.deepEqual(M(["a", "b"], ["a", "b", "c"], ["b", "d"]), ["b", "c", "d"]);
});

test("sans base (premier envoi) : une liste vide ne fait rien perdre", () => {
  assert.deepEqual(M(undefined, [], [{ id: 1 }]), [{ id: 1 }]);
  assert.deepEqual(M(undefined, [{ id: 1 }], []), [{ id: 1 }]);
});
