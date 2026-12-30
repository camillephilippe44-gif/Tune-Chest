/** Mode audio de l'iPhone (src/js/shared/playback/audio-session.js) : filmer après avoir joué. */
import assert from "node:assert/strict";
import test from "node:test";

const session = { type: "auto" };
const modes = [];
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    audioSession: session,
    mediaDevices: { getUserMedia: async () => modes.push(session.type) },
  },
});
const { allowPlayback } = await import("../../src/js/shared/playback/audio-session.js");
const { hasSound, openCamera } = await import("../../src/js/features/videos/camera.js");

test("après une lecture, la caméra est demandée en mode enregistrement", async () => {
  allowPlayback();
  await openCamera("environment");
  assert.deepEqual(modes, ["play-and-record"]);
});

test("un micro arrêté ou coupé se voit avant de filmer", () => {
  const film = (track) => ({ getAudioTracks: () => (track ? [track] : []) });
  assert.ok(hasSound(film({ readyState: "live", muted: false })));
  assert.ok(!hasSound(film({ readyState: "live", muted: true })));
  assert.ok(!hasSound(film({ readyState: "ended", muted: false })));
  assert.ok(!hasSound(film()));
});
