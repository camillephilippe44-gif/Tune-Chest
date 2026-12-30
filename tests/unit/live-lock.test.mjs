/** Noms des titres et verrou du Live (src/js/features/songs/live/). */
import "./setup.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createLock } from "../../src/js/features/songs/live/live-lock.js";
import * as names from "../../src/js/features/songs/live/live-names.js";
import { liveSettings } from "../../src/js/features/songs/live/live-settings.js";

const LINE = { title: "Air A / Air B", titleParts: [{ title: "Air A" }, { title: "Air B" }] };

test("un titre s'écrit en entier, ou par son premier morceau", () => {
  liveSettings.names = "";
  assert.equal(names.getShownName(LINE), "Air A / Air B");
  liveSettings.names = "first";
  assert.equal(names.getShownName(LINE), "Air A");
  assert.equal(names.getShownName({ title: "Une chanson" }), "Une chanson");
  assert.ok(names.hidesOtherTunes({ subParts: [{}] }));
  liveSettings.names = "line";
  assert.equal(names.getShownName(LINE), "Air A / Air B");
  assert.ok(names.isOnOneLine());
});

test("un appui verrouille, il faut rester appuyé pour déverrouiller", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const button = Object.assign(new EventTarget(), { classList: { toggle() {} } });
  const send = (name) => button.dispatchEvent(Object.assign(new Event(name), { detail: 1 }));
  const press = (duration) => {
    send("pointerdown");
    context.mock.timers.tick(duration);
    send("pointerup");
    send("click");
  };
  const lock = createLock(button, { showHint() {}, onChange() {} });
  press(50);
  assert.ok(lock.isLocked());
  press(200);
  assert.ok(lock.isLocked(), "un appui court ne suffit pas");
  press(800);
  assert.ok(!lock.isLocked());
  lock.stop();
});
