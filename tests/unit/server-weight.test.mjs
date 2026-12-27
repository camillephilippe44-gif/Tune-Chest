/** Poids sur le serveur : rien n'est envoyé ni téléchargé deux fois. */
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { setAccount } from "../../src/js/services/account.js";
import { packBackup, unpackBackup, uploadChanges } from "../../src/js/services/backups.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import {
  fetchSharedCatalogues,
  forgetSharedCatalogues,
} from "../../src/js/services/shared-catalogues.js";
import { fetchDocumentIfChanged } from "../../src/js/features/shared-documents/server.js";

const HOUR = 3600e3;
let calls = [];
const isWrite = ({ method }) => method === "POST";

/** `answer(adresse)` rend le contenu de la réponse. */
function answerWith(answer) {
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, ...options });
    return { ok: true, status: 200, text: async () => JSON.stringify(answer(url) ?? null) };
  };
}

/** Fausse armoire de l'appareil (IndexedDB), pour les catalogues gardés. */
function installStore() {
  const records = new Map();
  const createStore = () => ({
    getAll: () => ({ result: [...records.values()] }),
    put: (record) => ({ result: records.set(record.id, structuredClone(record)) }),
    delete: (id) => ({ result: records.delete(id) }),
    clear: () => ({ result: records.clear() }),
  });
  const database = {
    transaction() {
      const transaction = { objectStore: createStore };
      setTimeout(() => transaction.oncomplete());
      return transaction;
    },
  };
  globalThis.indexedDB = {
    open() {
      const request = { result: database };
      setTimeout(() => request.onsuccess());
      return request;
    },
  };
  return records;
}
const records = installStore();

beforeEach(async () => {
  calls = [];
  localStorage.clear();
  const access = { at: "J", rt: "R", uid: "moi", exp: Date.now() + HOUR };
  setAccount({ ...access, auto: true, sync: true });
  await forgetSharedCatalogues();
});

test("sauvegarde : le catalogue ouvert n'est envoyé qu'une fois, et revient à la lecture", () => {
  const S = { tunes: [{ id: 1 }], sets: [] };
  const backup = {
    v: 3,
    S,
    cur: "b",
    profiles: [
      { id: "a", S: {} },
      { id: "b", S },
    ],
  };
  const sent = packBackup(backup);
  assert.equal("S" in sent, false);
  assert.deepEqual(unpackBackup(sent), backup);
  assert.deepEqual(unpackBackup(backup), backup);
  assert.deepEqual(packBackup({ ...backup, cur: "z" }).S, S);
  assert.equal(unpackBackup(undefined), undefined);
});

test("sauvegarde automatique : une toutes les trois heures au plus avec la synchro", async () => {
  getCatalogue().tunes = [{ id: 1, title: "The Butterfly" }];
  let age = HOUR;
  answerWith((url) =>
    url.includes("created_at") ? [{ created_at: new Date(Date.now() - age).toISOString() }] : null,
  );
  assert.equal(await uploadChanges(), false);
  assert.equal(calls.filter(isWrite).length, 0);

  age = 4 * HOUR;
  assert.equal(await uploadChanges(), true);
  const [{ body }] = calls.filter(isWrite);
  assert.equal(JSON.parse(body).data.S, undefined);
  assert.equal(unpackBackup(JSON.parse(body).data).S.tunes.length, 1);
});

test("sauvegarde automatique : sans synchro, elle part toujours", async () => {
  setAccount({ at: "J", uid: "moi", exp: Date.now() + HOUR, auto: true });
  getCatalogue().tunes = [{ id: 2, title: "Kesh" }];
  answerWith(() => null);
  assert.equal(await uploadChanges(), true);
  assert.equal(calls.length, 1);
});

test("catalogues des amis : seuls ceux qui ont changé sont téléchargés", async (context) => {
  context.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let owners = [
    { user_id: "a", pseudo: "Ann", updated_at: "1" },
    { user_id: "b", pseudo: "Bob", updated_at: "1" },
  ];
  answerWith((url) => {
    if (url.includes("/members")) return [];
    if (!url.includes("data")) return owners;
    const ids = /in\.\((.*)\)/.exec(url)[1].split(",");
    return owners
      .filter(({ user_id: id }) => ids.includes(id))
      .map((owner) => ({ ...owner, data: { tunes: [`${owner.user_id}${owner.updated_at}`] } }));
  });
  const listDownloads = () => calls.filter(({ url }) => url.includes("data")).map(({ url }) => url);
  const listTunes = (catalogues) => catalogues.map(({ data }) => data.tunes[0]);

  assert.deepEqual(listTunes(await fetchSharedCatalogues()), ["a1", "b1"]);
  assert.equal(listDownloads().length, 1);

  context.mock.timers.tick(2 * 60 * 1000);
  calls = [];
  owners = [
    { ...owners[0], pseudo: "Anna" },
    { ...owners[1], updated_at: "2" },
  ];
  const second = await fetchSharedCatalogues();
  assert.deepEqual(listTunes(second), ["a1", "b2"]);
  assert.equal(second[0].pseudo, "Anna");
  assert.match(listDownloads()[0], /in\.\(b\)/);

  // Plus amis : la copie disparaît aussi de l'appareil.
  context.mock.timers.tick(2 * 60 * 1000);
  calls = [];
  owners = [owners[1]];
  assert.deepEqual(listTunes(await fetchSharedCatalogues()), ["b2"]);
  assert.equal(listDownloads().length, 0);
  assert.deepEqual([...records.keys()], ["b"]);
});

test("partage : le contenu n'est demandé que si la version a changé", async () => {
  let rev = 3;
  answerWith((url) => [url.includes("data") ? { rev, data: { x: 1 } } : { rev }]);
  assert.deepEqual(await fetchDocumentIfChanged("d", 3), { rev: 3 });
  assert.equal(calls.length, 1);
  rev = 4;
  assert.deepEqual(await fetchDocumentIfChanged("d", 3), { rev: 4, data: { x: 1 } });
  calls = [];
  await fetchDocumentIfChanged("d");
  assert.equal(calls.length, 1);
  answerWith(() => []);
  assert.equal(await fetchDocumentIfChanged("d", 3), undefined);
});
