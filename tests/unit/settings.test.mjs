/** Réglages : test de notification, recadrage de photo (src/js/features/settings/). */
import assert from "node:assert/strict";
import test from "node:test";
import { PRIVACY, PRIVACY_EN } from "../../src/data/privacy.js";
import { describeTuneCounts } from "../../src/js/features/settings/public-counts.js";
import { CropFrame } from "../../src/js/features/settings/crop-frame.js";
import {
  describeTestFailure,
  describeTestResult,
  readReport,
} from "../../src/js/features/settings/push-test.js";

import { describeFailure, isSameEmail } from "../../src/js/features/settings/delete-account.js";

const answer = (report) => ({ status: 200, content: JSON.stringify(report) });

test("le compte rendu du serveur se lit même s'il est abîmé", () => {
  assert.deepEqual(readReport(answer({ gone: ["x"] })), { gone: ["x"] });
  assert.deepEqual(readReport({ content: "oups" }), {});
  assert.deepEqual(readReport(null), {});
});

test("une notification partie est annoncée avec le nombre d'appareils", () => {
  assert.match(describeTestResult(answer({ subs: 2, sent: 1 })), /à 1 appareil sur 2\./);
  const partial = describeTestResult(answer({ subs: 3, sent: 2, errors: ["410"] }));
  assert.match(partial, /à 2 appareils sur 3\..*Appareils refusés : 410$/);
});

test("un échec dit quoi faire", () => {
  assert.match(describeTestResult(null), /pas répondu en 12 s/);
  assert.match(describeTestResult(answer({ subs: 0 })), /Aucun appareil abonné/);
  assert.match(describeTestResult({ status: 401 }), /Verify JWT/);
  assert.match(describeTestResult({ status: 404 }), /n’est pas déployée/);
  const refused = (error) => describeTestResult(answer({ subs: 1, sent: 0, errors: [error] }));
  assert.match(refused("403 BadJwtToken"), /clés VAPID/);
  assert.match(refused("410"), /abonnement périmé/);
  assert.match(describeTestResult(answer({ subs: 1 })), /raison inconnue$/);
});

test("un serveur sans fonction de test est reconnu", () => {
  assert.match(describeTestFailure({ message: "PGRST202" }, "x"), /n’existe pas sur le serveur/);
  assert.equal(describeTestFailure({}, "hors ligne"), "Test impossible : hors ligne");
});

test("la photo remplit toujours le cadre, centrée au départ", () => {
  const frame = new CropFrame(400, 200, 100);
  assert.deepEqual([frame.x, frame.y], [-50, 0]);
  frame.moveBy(500, 500);
  assert.deepEqual([frame.x, frame.y], [0, 0]);
  frame.moveBy(-500, -500);
  assert.deepEqual([frame.x, frame.y], [-100, 0]);
});

test("le zoom garde le centre et reste entre 1 et 4", () => {
  const frame = new CropFrame(200, 200, 100);
  frame.zoomTo(2);
  assert.deepEqual(frame.getVisibleSquare(), { x: 50, y: 50, size: 100 });
  frame.zoomTo(10);
  assert.equal(frame.zoom, 4);
  frame.zoomTo(0);
  assert.deepEqual([frame.zoom, frame.x, frame.y], [1, 0, 0]);
});

test("catalogue visible : ce que les autres voient ou non", () => {
  const tunes = [{}, {}, { draft: 1 }, { learn: 1, priv: 1 }, { priv: 1 }];
  assert.equal(
    describeTuneCounts({ tunes }).join(""),
    " · 2 morceaux visibles · non visibles : 1 brouillon, 1 à apprendre, 1 privé",
  );
  assert.deepEqual(describeTuneCounts({ tunes: [{}] }), [" · 1 morceau visible"]);
});

test("supprimer son compte demande son adresse exacte", () => {
  assert.equal(isSameEmail(" Lea@Exemple.fr ", "lea@exemple.fr"), true);
  assert.equal(isSameEmail("lea@exemple", "lea@exemple.fr"), false);
  assert.equal(isSameEmail("", ""), false);
});

test("une suppression ratée dit que rien n'a été effacé", () => {
  assert.match(describeFailure({ status: 404 }), /pas encore disponible : rien n’a été effacé/);
  assert.match(describeFailure({ status: 500, message: "panne" }), /^Rien n’a été effacé\. /);
});

test("la page Confidentialité a les mêmes parties dans les deux langues", () => {
  assert.equal(PRIVACY.length, PRIVACY_EN.length);
  const countItems = ([, body]) => body.split("<li>").length;
  assert.deepEqual(PRIVACY.map(countItems), PRIVACY_EN.map(countItems));
});
