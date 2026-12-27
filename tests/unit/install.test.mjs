/** Message de présentation de l'appli (src/js/features/install/message.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { APP_URL, createEmailLink, writeMessage } from "../../src/js/features/install/message.js";

test("le message donne une seule fois le lien public", () => {
  const message = writeMessage((line) => line);
  assert.equal(message.split(APP_URL).length, 2);
  assert.ok(!/beta|enseign/i.test(message));
  assert.match(message, /groupes, en cours de développement/);
});

test("l'email garde les retours à la ligne et les accents", () => {
  const url = new URL(createEmailLink("Été & cie", "ligne 1\nligne 2"));
  assert.equal(url.searchParams.get("subject"), "Été & cie");
  assert.equal(url.searchParams.get("body"), "ligne 1\nligne 2");
});
