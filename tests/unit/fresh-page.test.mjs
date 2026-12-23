/** Page à jour après une publication (src/js/features/fresh-page/page-version.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { readLabel, readVersion } from "../../src/js/shared/app-version.js";
import {
  canRetry,
  withoutReloadMark,
  withReloadMark,
} from "../../src/js/features/fresh-page/page-version.js";

test("lit la version annoncée par la page", () => {
  assert.equal(readVersion('APPV="tc-v612",APPL="6.9 β32"'), "tc-v612");
  assert.equal(readLabel('APPV="tc-v612",APPL="6.9 β32"'), "6.9 β32");
  assert.equal(readVersion(""), "");
  assert.equal(readVersion(undefined), "");
});

test("ne recharge qu'une fois par période de dix minutes", () => {
  const now = 10_000_000;
  assert.equal(canRetry(0, now), true);
  assert.equal(canRetry(now - 60_000, now), false);
  assert.equal(canRetry(now - 11 * 60_000, now), true);
});

test("la marque de rechargement s'enlève sans toucher au reste de l'adresse", () => {
  const address = "https://exemple.test/beta/?abo=x#tab=inb";
  const marked = withReloadMark(address, 42);
  assert.equal(marked, "https://exemple.test/beta/?abo=x&maj=42#tab=inb");
  assert.equal(withoutReloadMark(marked), address);
  assert.equal(withoutReloadMark(address), address);
});
