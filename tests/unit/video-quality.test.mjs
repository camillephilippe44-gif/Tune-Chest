/** Qualité des vidéos de cours (src/js/features/videos/quality.js). */
import assert from "node:assert/strict";
import test from "node:test";
import * as quality from "../../src/js/features/videos/quality.js";

const camera = (width, height) => ({
  getCapabilities: () => ({ width: { max: width }, height: { max: height } }),
});

test("le poids suit l'image obtenue, téléphone droit ou couché", () => {
  assert.equal(quality.describeSize({ width: 1280, height: 720 }), "720p · ≈ 20 Mo/min");
  assert.equal(quality.describeSize({ width: 1080, height: 1920 }), "1080p · ≈ 42 Mo/min");
  assert.equal(quality.describeSize({ width: 640, height: 480 }), "480p · ≈ 8 Mo/min");
  assert.equal(quality.describeSize({}), "720p · ≈ 20 Mo/min");
});

test("la meilleure qualité disparaît si la caméra ne la fait pas", () => {
  assert.equal(quality.getVideoQuality(), "m");
  assert.ok(quality.isBestUseful(), "caméra inconnue : tout est proposé");
  quality.rememberCamera({});
  assert.ok(quality.isBestUseful());
  quality.rememberCamera(camera(1280, 720));
  assert.ok(!quality.isBestUseful());
  quality.rememberCamera(camera(4032, 3024));
  assert.ok(quality.isBestUseful());
});
