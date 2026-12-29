/** Données remplacées par la synchro pendant qu'une fenêtre est ouverte (core/replace-content.js). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { replaceContent } from "../../src/js/core/replace-content.js";

test("une date ajoutée après la synchro va dans le vrai groupe", () => {
  const catalogue = { bands: [{ id: "a", ev: [{ id: "e1", d: "2026-12-29" }] }] };
  const [band] = catalogue.bands;
  replaceContent(catalogue, { bands: [{ id: "a", ev: [{ id: "e1", d: "2026-12-30" }] }] });
  band.ev.push({ id: "e2" });
  assert.equal(catalogue.bands[0], band);
  assert.deepEqual(catalogue.bands[0].ev, [{ id: "e1", d: "2026-12-30" }, { id: "e2" }]);
});

test("objets retrouvés par identifiant, même déplacés ; retirés et ajoutés suivis", () => {
  const [one, two] = [{ id: 1 }, { id: 2, t: "x" }];
  const data = { list: [one, two, { id: 3 }] };
  replaceContent(data, { list: [{ id: 4 }, { id: 2, t: "y" }, { id: 1 }] });
  assert.deepEqual(data.list, [{ id: 4 }, { id: 2, t: "y" }, { id: 1 }]);
  assert.equal(data.list[1], two);
  assert.equal(data.list[2], one);
});

test("le résultat est toujours exactement le nouveau contenu", () => {
  const cases = [
    [{ a: 1, b: { c: 1 } }, { b: { d: 2 } }],
    [{ a: [1, 2, 3] }, { a: [3] }],
    [{ a: [] }, { a: {} }],
    [{ a: { b: 1 } }, { a: null }],
    [
      {
        a: [
          { id: 1, x: 1 },
          { id: 1, x: 2 },
        ],
      },
      {
        a: [
          { id: 1, x: 3 },
          { id: 1, x: 4 },
        ],
      },
    ],
    [{ a: [{ x: 1 }, null] }, { a: [null, { x: 2 }, "t"] }],
  ];
  for (const [target, source] of cases) {
    const expected = structuredClone(source);
    replaceContent(target, source);
    assert.deepEqual(target, expected);
  }
});
