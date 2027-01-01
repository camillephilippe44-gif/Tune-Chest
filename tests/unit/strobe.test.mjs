/** Accordeur stroboscopique : vitesse de glissement et écart (features/tools/strobe-meter.js). */
import assert from "node:assert/strict";
import test from "node:test";
import { createStrobeMeter } from "../../src/js/features/tools/strobe-meter.js";

const SAMPLE_RATE = 48000;
const BLOCK = 4096;

/** Corde qui sonne une seconde, avec ses harmoniques et un peu de bruit, lue bloc après bloc. */
function listen(target, cents, { harmonics = [1, 0.6, 0.4, 0.3, 0.2, 0.1], noise = 0.01 } = {}) {
  const frequency = target * 2 ** (cents / 1200);
  const meter = createStrobeMeter(target, SAMPLE_RATE);
  let seed = 1;
  for (let start = 0; start < SAMPLE_RATE; start += BLOCK) {
    const samples = Float32Array.from({ length: BLOCK }, (_, index) => {
      const phase = (2 * Math.PI * frequency * (start + index)) / SAMPLE_RATE;
      seed = (seed * 16807) % 2147483647;
      const sound = harmonics.reduce(
        (sum, level, rank) => sum + level * Math.sin((rank + 1) * phase),
        0,
      );
      return 0.1 * sound + noise * (seed / 2147483647 - 0.5);
    });
    meter.read(samples);
  }
  return meter;
}

test("mesure l'écart au dixième de cent, du banjo grave au mi aigu", () => {
  for (const target of [73.42, 98, 196, 293.66, 440, 659.26, 880]) {
    for (const cents of [-40, -5, -0.5, 0, 0.3, 2, 30]) {
      const found = listen(target, cents).getCents();
      const allowed = Math.max(0.1, Math.abs(cents) * 0.02);
      assert.ok(Math.abs(found - cents) < allowed, `${target} Hz, ${cents} : ${found}`);
    }
  }
});

test("les bandes vont à droite si c'est trop haut, deux fois plus vite à l'octave", () => {
  const [note, octave] = listen(440, 10).getBands();
  assert.ok(Math.abs(note.drift - 2.55) < 0.05, String(note.drift));
  assert.ok(Math.abs(octave.drift - 2 * note.drift) < 0.1);
  assert.ok(listen(440, -10).getBands()[0].drift < 0);
});

test("fondamentale presque absente : les octaves suffisent", () => {
  const found = listen(146.83, 4, { harmonics: [0.01, 1, 0.8, 0.5] }).getCents();
  assert.ok(Math.abs(found - 4) < 0.15, String(found));
});

test("silence : aucun écart", () => {
  const meter = createStrobeMeter(440, SAMPLE_RATE);
  meter.read(new Float32Array(BLOCK));
  assert.equal(meter.getCents(), null);
});
