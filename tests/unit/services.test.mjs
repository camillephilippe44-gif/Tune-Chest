/** Accès aux données (src/js/services/) : compte, serveur, pseudo. Aucun appel réel. */
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { getAccount, getToken, setAccount } from "../../src/js/services/account.js";
import { getDeviceKind } from "../../src/js/services/device.js";
import * as members from "../../src/js/services/members.js";
import { SERVER_KEY, SERVER_URL } from "../../src/js/services/server-address.js";
import { describeError, requestAnonymously, requestServer } from "../../src/js/services/server.js";

const HOUR = 3600e3;
const ACCOUNT = { at: "JETON", rt: "R1", uid: "u1" };
const openAccount = () => setAccount({ ...ACCOUNT, exp: Date.now() + HOUR });
const expireAccount = () => setAccount({ ...ACCOUNT, exp: Date.now() - 1000 });

/** Appels reçus par le faux serveur : `{ url, headers, method, body }`. */
let calls = [];

/** `answer(url)` rend `{ status, body }`. */
function answerWith(answer) {
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, ...options });
    const { status = 200, body = "" } = answer(url) || {};
    const text = typeof body === "string" ? body : JSON.stringify(body);
    return {
      ok: status < 300,
      status,
      text: async () => text,
      json: async () => JSON.parse(text),
    };
  };
}

function setDevice(device) {
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { onLine: true, userAgent: "Mozilla/5.0 (iPhone)", maxTouchPoints: 5, ...device },
  });
}

beforeEach(() => {
  calls = [];
  localStorage.clear();
  members.forgetPseudo();
  setDevice();
  answerWith(() => ({ body: "[]" }));
});

test("sans compte : adresse, clé publique, réponse lue", async () => {
  answerWith(() => ({ body: [{ id: 1 }] }));
  assert.deepEqual(await requestAnonymously("/rest/v1/x?select=id"), [{ id: 1 }]);
  const [{ url, headers }] = calls;
  assert.equal(url, `${SERVER_URL}/rest/v1/x?select=id`);
  assert.equal(headers.apikey, SERVER_KEY);
  assert.equal(headers["Content-Type"], "application/json");
  assert.equal(headers.Authorization, undefined);
});

test("une réponse vide rend `null`", async () => {
  answerWith(() => ({ status: 204 }));
  assert.equal(await requestAnonymously("/rest/v1/x", { method: "DELETE" }), null);
});

test("une erreur du serveur garde son message, son statut et son code", async () => {
  answerWith(() => ({ status: 409, body: { message: "duplicate key", code: "23505" } }));
  await assert.rejects(requestAnonymously("/rest/v1/x"), {
    message: "duplicate key",
    status: 409,
    code: "23505",
  });
  answerWith(() => ({ status: 500 }));
  await assert.rejects(requestAnonymously("/rest/v1/x"), /Erreur 500/);
});

test("avec un compte : le jeton est envoyé", async () => {
  openAccount();
  await requestServer("/rest/v1/x");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.Authorization, "Bearer JETON");
});

test("sans compte, un appel qui en demande un échoue sans rien envoyer", async () => {
  await assert.rejects(requestServer("/rest/v1/x"), { auth: true, message: /Session expirée/ });
  assert.equal(calls.length, 0);
});

test("jeton expiré : renouvelé une seule fois pour deux appels en même temps", async () => {
  expireAccount();
  const session = { access_token: "NEUF", refresh_token: "R2", expires_in: 3600 };
  answerWith((url) => ({ body: url.includes("grant_type=refresh_token") ? session : "[]" }));
  await Promise.all([requestServer("/rest/v1/a"), requestServer("/rest/v1/b")]);
  const renewals = calls.filter(({ url }) => url.includes("grant_type=refresh_token"));
  assert.equal(renewals.length, 1);
  assert.equal(JSON.parse(renewals[0].body).refresh_token, "R1");
  const requests = calls.filter(({ url }) => url.includes("/rest/"));
  assert.deepEqual(
    requests.map(({ headers }) => headers.Authorization),
    ["Bearer NEUF", "Bearer NEUF"],
  );
  assert.equal(getAccount().at, "NEUF");
  assert.equal(getAccount().rt, "R2");
  assert.equal(getAccount().uid, "u1");
  assert.equal(localStorage.getItem("sessioncat_hadacc"), "1");
});

test("jeton refusé : la connexion est notée comme expirée", async () => {
  expireAccount();
  answerWith(() => ({ status: 400, body: { error: "invalid_grant" } }));
  assert.equal(await getToken(), null);
  assert.equal(getAccount().dead, 1);
});

test("panne du serveur pendant le renouvellement : le compte reste connecté", async () => {
  expireAccount();
  answerWith(() => ({ status: 503, body: {} }));
  assert.equal(await getToken(), null);
  assert.equal(getAccount().dead, undefined);
});

test("les erreurs sont expliquées clairement", () => {
  assert.equal(describeError(new Error("Failed to fetch")), "Pas de connexion internet.");
  assert.match(describeError({ message: "x", status: 429 }), /Trop de demandes/);
  assert.match(describeError(new Error("Token has expired")), /Code incorrect ou expiré/);
  assert.equal(describeError(new Error("autre")), "autre");
  setDevice({ onLine: false });
  assert.equal(describeError(new Error("x")), "Pas de connexion internet.");
});

test("pseudo : longueur vérifiée avant tout envoi", async () => {
  openAccount();
  await assert.rejects(members.savePseudo(" a "), /entre 2 et 30/);
  assert.equal(calls.length, 0);
});

test("pseudo déjà pris : message clair", async () => {
  openAccount();
  answerWith(() => ({ status: 409, body: { message: "duplicate key value", code: "23505" } }));
  await assert.rejects(members.savePseudo("Camille"), /déjà pris/);
});

test("pseudo : enregistré, puis relu sans nouvel appel", async () => {
  openAccount();
  answerWith(() => ({ status: 201 }));
  assert.equal(await members.savePseudo("  Jo   la  flûte "), "Jo la flûte");
  assert.deepEqual(JSON.parse(calls[0].body), { user_id: "u1", pseudo: "Jo la flûte" });
  assert.equal(await members.loadPseudo(), "Jo la flûte");
  assert.equal(calls.length, 1);
});

test("musiciens : noms et photos chargés une seule fois", async () => {
  openAccount();
  const member = { user_id: "u2", avatar: "photo", prenom: "Ana", nom: "Lee" };
  answerWith(() => ({ body: [member] }));
  await members.loadMembers(["u2", "u2", ""]);
  await members.loadMembers(["u2"]);
  assert.equal(calls.length, 1);
  assert.equal(members.getFullName("u2"), "Ana Lee");
  assert.equal(members.getPhoto("u2"), "photo");
});

test("appareil reconnu", () => {
  assert.equal(getDeviceKind(), "iPhone");
});
