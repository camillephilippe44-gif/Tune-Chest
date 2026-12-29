/** Ralenti et transposition en direct (src/js/features/recorder/player/sound/time-stretch.worklet.js). */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const SOUND = new URL("../../src/js/features/recorder/player/sound/", import.meta.url);
const RATE = 16000;
const QUANTUM = 128;
let TimeStretch = null;
globalThis.sampleRate = RATE;
globalThis.AudioWorkletProcessor = class {
  port = { sent: [], postMessage: (message) => this.port.sent.push(message) };
};
globalThis.registerProcessor = (_, processor) => (TimeStretch = processor);
await import("../../src/js/features/recorder/player/sound/time-stretch.worklet.js");

const createTone = (hertz, seconds) =>
  Float32Array.from(
    { length: RATE * seconds },
    (_, index) => 0.4 * Math.sin((2 * Math.PI * hertz * index) / RATE),
  );
const countCycles = (samples) =>
  samples.filter((sample, index) => index && samples[index - 1] < 0 && sample >= 0).length;

function startStretch(samples, settings) {
  const processor = new TimeStretch();
  const send = (type, message) => processor.port.onmessage({ data: { type, ...message } });
  const padded = new Float32Array(samples.length + RATE);
  padded.set(samples);
  const outline = Float32Array.from({ length: padded.length / 8 }, (_, index) => {
    return padded.subarray(index * 8, index * 8 + 8).reduce((sum, one) => sum + one, 0) / 8;
  });
  send("load", { samples: padded, length: samples.length, rate: RATE, outline, outlineStep: 8 });
  send("start", { position: 0, run: 1, speed: 1, pitch: 1, loop: null, ...settings });
  const listen = (seconds) => {
    const heard = new Float32Array(Math.floor((RATE * seconds) / QUANTUM) * QUANTUM);
    for (let start = 0; start < heard.length; start += QUANTUM) {
      processor.process([], [[heard.subarray(start, start + QUANTUM)]]);
    }
    return heard;
  };
  return { processor, send, listen };
}

test("ralenti : même hauteur, et deux fois plus long", () => {
  const { processor, listen } = startStretch(createTone(440, 2), { speed: 0.5 });
  listen(1);
  assert.ok(Math.abs(countCycles(listen(1)) - 440) < 5);
  assert.ok(Math.abs(processor.nominal / RATE - 1) < 0.05);
  listen(1.9);
  assert.deepEqual(processor.port.sent, []);
  listen(0.2);
  assert.deepEqual(processor.port.sent, [{ ended: 1 }]);
});

test("transposition : une octave plus haut, à la même vitesse", () => {
  const { processor, listen } = startStretch(createTone(300, 3), { pitch: 2 });
  listen(0.5);
  assert.ok(Math.abs(countCycles(listen(1)) - 600) < 8);
  assert.ok(Math.abs(processor.nominal / RATE - 1.5) < 0.06);
});

test("la vitesse change en cours de route, sans claquement", () => {
  const { processor, send, listen } = startStretch(createTone(440, 4), { speed: 0.9 });
  const before = listen(0.5);
  send("change", { speed: 0.6, pitch: 1 });
  const after = listen(1);
  const heard = [...before, ...after].slice(1000);
  const jump = heard.reduce((top, one, index) => {
    return index ? Math.max(top, Math.abs(one - heard[index - 1])) : top;
  }, 0);
  assert.ok(jump < 0.1, `saut de ${jump}`);
  assert.ok(Math.abs(processor.nominal / RATE - 1.05) < 0.06);
});

test("boucle : la lecture reste entre A et B ; l'arrêt rend le silence", () => {
  const loop = { start: RATE, end: 1.5 * RATE };
  const { processor, send, listen } = startStretch(createTone(440, 4), {
    position: RATE,
    speed: 0.8,
    loop,
  });
  for (let count = 0; count < 20; count++) {
    listen(0.2);
    assert.ok(processor.nominal >= loop.start && processor.nominal < loop.end);
  }
  send("stop");
  listen(0.1);
  assert.ok(listen(0.1).every((sample) => sample === 0));
  assert.deepEqual(processor.port.sent, []);
});

test("son fidèle : même hauteur, deux voies gardées, sans claquement au déplacement", async () => {
  const quick = await readFile(new URL("time-stretch.worklet.js", SOUND), "utf8");
  const fine = await readFile(new URL("fine-stretch.worklet.js", SOUND), "utf8");
  // Les deux scripts forment un seul programme, comme dans stretched-source.js.
  new Function(`${quick}\n${fine}`)();
  const processor = new TimeStretch();
  const send = (type, message) => processor.port.onmessage({ data: { type, ...message } });
  const channels = [createTone(440, 3), createTone(660, 3)];
  const settings = { run: 1, speed: 0.5, pitch: 1, loop: null };
  send("load", { channels, length: 3 * RATE, rate: RATE });
  send("start", { position: 0, ...settings });
  const listen = (seconds) => {
    const size = Math.floor((RATE * seconds) / QUANTUM) * QUANTUM;
    const heard = [new Float32Array(size), new Float32Array(size)];
    for (let start = 0; start < size; start += QUANTUM) {
      processor.process([], [heard.map((one) => one.subarray(start, start + QUANTUM))]);
    }
    return heard;
  };
  listen(0.5);
  const [left, right] = listen(1);
  assert.ok(Math.abs(countCycles(left) - 440) < 5);
  assert.ok(Math.abs(countCycles(right) - 660) < 7);
  const level = Math.max(...left);
  assert.ok(level > 0.36 && level < 0.44, `niveau ${level}`);
  send("start", { position: 2 * RATE, ...settings });
  const [moved] = listen(1);
  const jumps = moved.map((one, index) => (index ? Math.abs(one - moved[index - 1]) : 0));
  assert.ok(Math.max(...jumps) < 0.12);
  listen(1.4);
  assert.deepEqual(processor.port.sent, [{ ended: 1 }]);
});
