import assert from "node:assert/strict";
import { test } from "node:test";
import { needsVideo } from "../../src/js/features/wake-lock/device.js";

const iPhone = (version, changes) => ({
  userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) AppleWebKit/605.1.15`,
  isInstalled: true,
  isTouchMac: false,
  hasWakeLock: true,
  hasCookieStore: false,
  ...changes,
});

test("appli installée avant iOS 18.4 : le verrou de veille est sans effet, il faut la vidéo", () => {
  assert.equal(needsVideo(iPhone("16_7_16")), true);
  assert.equal(needsVideo(iPhone("18_3_1")), true);
  assert.equal(needsVideo(iPhone("18_4")), false);
  assert.equal(needsVideo(iPhone("26_1")), false);
});

test("dans Safari, le verrou marche dès qu'il existe", () => {
  assert.equal(needsVideo(iPhone("16_7_16", { isInstalled: false })), false);
  assert.equal(needsVideo(iPhone("15_8", { isInstalled: false, hasWakeLock: false })), true);
});

test("l'iPad se présente comme un Mac ; les autres appareils n'ont pas besoin de vidéo", () => {
  const iPad = { userAgent: "(Macintosh; Intel Mac OS X 10_15_7)", isTouchMac: true };
  assert.equal(needsVideo(iPhone("", iPad)), true);
  assert.equal(needsVideo(iPhone("", { ...iPad, hasCookieStore: true })), false);
  assert.equal(needsVideo(iPhone("", { userAgent: "Android 14", hasWakeLock: false })), false);
});
