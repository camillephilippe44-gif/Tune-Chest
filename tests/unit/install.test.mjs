/** Message de présentation de l'appli (src/js/features/install/message.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  createEmailLink,
  getPublicUrl,
  writeMessage,
} from "../../src/js/features/install/message.js";

const SITE = "https://camillephilippe44-gif.github.io/Tune-Chest/";

/** Le message, comme s'il était écrit depuis l'appli ouverte à cette adresse. */
function writeFrom(pathname) {
  const before = globalThis.location;
  globalThis.location = { pathname };
  try {
    return { url: getPublicUrl(), message: writeMessage((line) => line) };
  } finally {
    globalThis.location = before;
  }
}

test("ReelMate se présente avec sa version publique, donnée une seule fois", () => {
  const { url, message } = writeFrom("/Tune-Chest/beta/");
  assert.equal(url, SITE);
  assert.equal(message.split(`\n${url}\n`).length, 2);
  assert.ok(!/beta|enseign|groupe/i.test(message));
});

test("Band et Teach se présentent avec leur nom et la version ouverte", () => {
  const band = writeFrom("/Tune-Chest/beta/band/");
  assert.equal(band.url, `${SITE}beta/band/`);
  assert.match(band.message, /ReelMate Band/);
  const teach = writeFrom("/Tune-Chest/teach/");
  assert.equal(teach.url, `${SITE}teach/`);
  assert.match(teach.message, /ReelMate Teach/);
});

test("l'email garde les retours à la ligne et les accents", () => {
  const url = new URL(createEmailLink("Été & cie", "ligne 1\nligne 2"));
  assert.equal(url.searchParams.get("subject"), "Été & cie");
  assert.equal(url.searchParams.get("body"), "ligne 1\nligne 2");
});
