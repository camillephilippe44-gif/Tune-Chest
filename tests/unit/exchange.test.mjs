/** Échanges : morceaux reçus et répertoire de groupe publié (src/js/features/exchange/). */
import assert from "node:assert/strict";
import test from "node:test";
import { createPublication } from "../../src/js/features/exchange/publication.js";
import { countContent, isCatalogue } from "../../src/js/features/exchange/received.js";
import { getFingerprint } from "../../src/js/features/exchange/subscription.js";

const createData = () => ({
  tunes: [
    { id: 1, title: "Kesh", ctx: ["Bal"], stars: 5, note: "à moi", lvl: 3, wip: true },
    { id: 2, title: "Banshee", ctx: ["Bal"], priv: 1 },
    { id: 3, title: "Drowsy", ctx: ["Bal"], learn: true },
    { id: 4, title: "Libre" },
  ],
  sets: [
    { name: "Complète", ids: [1], ctx: ["Bal"] },
    { name: "Avec un morceau privé", ids: [1, 2], ctx: ["Bal"] },
  ],
});
const publish = (context) => createPublication(createData(), context, () => "jig");

test("rien de personnel ni de privé n'est publié", () => {
  const { tunes, sets } = publish("");
  assert.deepEqual(
    tunes.map(({ title }) => title),
    ["Kesh", "Libre"],
  );
  for (const personal of ["stars", "note", "lvl", "wip"]) assert.equal(personal in tunes[0], false);
  assert.deepEqual(
    sets.map(({ name }) => name),
    ["Complète"],
  );
});

test("on peut ne publier qu'un répertoire", () => {
  const { name, tunes } = publish("Bal");
  assert.equal(name, "Bal");
  assert.equal(tunes.length, 1);
});

test("une grille privée n'est pas publiée", () => {
  const tunes = [{ id: 1, title: "Kesh", grid: { priv: 1 }, galt: [{ m: [] }, { priv: 1 }] }];
  const [tune] = createPublication({ tunes, sets: [] }, "", () => "").tunes;
  assert.deepEqual([tune.grid, tune.galt], [{ m: [] }, []]);
});

test("un contenu reçu est reconnu et compté", () => {
  assert.equal(isCatalogue({ app: "tune-chest", tunes: [] }), true);
  assert.equal(isCatalogue({ app: "autre", tunes: [] }), false);
  assert.equal(isCatalogue(null), false);
  assert.equal(countContent({ tunes: [1] }), "1 morceau");
  assert.equal(countContent({ tunes: [1, 2], sets: [1] }), "2 morceaux et 1 suite");
});

test("l'empreinte change avec le texte", () => {
  assert.equal(getFingerprint("abc"), getFingerprint("abc"));
  assert.notEqual(getFingerprint("abc"), getFingerprint("abd"));
});
