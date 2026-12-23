/** Synchro entre appareils : garde-fous contre les pertes, contenu échangé. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isValid,
  moveToMain,
  packOwnAccount,
  packProfiles,
  pickOwnCatalogue,
} from "../../src/js/features/device-sync/profiles.js";
import {
  countLost,
  countTunes,
  isLargeLoss,
  isSuspicious,
} from "../../src/js/features/device-sync/safety.js";

const createContent = (count) => ({
  data: { main: { tunes: Array.from({ length: count }, (_, id) => ({ id })) } },
});

test("garde-fou : une perte importante et inexpliquée est signalée", () => {
  assert.equal(countTunes(createContent(7)), 7);
  assert.equal(countTunes(undefined), 0);
  assert.deepEqual(countLost(createContent(10), createContent(20)), { lost: 10, total: 20 });
  assert.equal(isSuspicious(createContent(10), createContent(20), 0), true);
  assert.equal(isSuspicious(createContent(17), createContent(20), 0), false);
});

test("garde-fou : les suppressions volontaires sont décomptées", () => {
  assert.equal(isSuspicious(createContent(10), createContent(20), 10), false);
});

test("question posée seulement si plus de la moitié disparaît", () => {
  assert.equal(isLargeLoss(20, 9), true);
  assert.equal(isLargeLoss(20, 10), false);
  assert.equal(isLargeLoss(9, 0), false);
});

test("compte de l'appareil : tous ses profils", () => {
  const profiles = [
    { id: "main", name: "Moi" },
    { id: "b", name: "Léa", photo: "p", x: 1 },
  ];
  assert.deepEqual(
    packProfiles(profiles, (id) => ({ tunes: [id] })),
    {
      v: 1,
      profiles: [
        { id: "main", name: "Moi", photo: "" },
        { id: "b", name: "Léa", photo: "p" },
      ],
      data: { main: { tunes: ["main"] }, b: { tunes: ["b"] } },
    },
  );
});

test("profil avec son propre compte : rangé sous « main », les autres inchangés", () => {
  const base = {
    data: {
      profiles: [{ id: "main" }, { id: "p1" }, { id: "p2", name: "Autre" }],
      data: { main: {}, p1: {}, p2: { tunes: [2] } },
    },
  };
  const content = packOwnAccount({ id: "p1", name: "Zoé" }, { tunes: [1] }, base);
  assert.deepEqual(content, {
    v: 1,
    profiles: [
      { id: "main", name: "Zoé", photo: "" },
      { id: "p2", name: "Autre" },
    ],
    data: { main: { tunes: [1] }, p2: { tunes: [2] } },
  });
  assert.deepEqual(pickOwnCatalogue(content, "p1"), { tunes: [1] });
});

test("ancien rangement : réuni à « main », sans rien perdre", () => {
  const old = {
    rev: 4,
    data: {
      profiles: [{ id: "p1", name: "Zoé" }],
      data: { main: { tunes: [{ id: 1 }] }, p1: { tunes: [{ id: 2 }] } },
    },
  };
  const { rev, data } = moveToMain(old, { id: "p1", name: "Zoé" });
  assert.equal(rev, 4);
  assert.deepEqual(data.profiles, [{ id: "main", name: "Zoé", photo: "" }]);
  assert.deepEqual(data.data, { main: { tunes: [{ id: 1 }, { id: 2 }] } });
  assert.equal(moveToMain(data, { id: "main" }), data);
  assert.equal(moveToMain(null, { id: "p1" }), null);
});

test("contenu du serveur abîmé : refusé", () => {
  assert.equal(isValid({ profiles: [{ id: "main" }], data: {} }), true);
  assert.equal(isValid({ profiles: [], data: {} }), false);
  assert.equal(isValid({ data: {} }), false);
  assert.equal(isValid(null), false);
});
