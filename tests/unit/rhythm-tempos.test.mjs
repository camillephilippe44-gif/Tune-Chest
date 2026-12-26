/** Tempo de chaque rythme, et enchaînement de morceaux de rythmes différents. */
import assert from "node:assert/strict";
import test from "node:test";
import { DOTTED, HALF, QUARTER, readRhythmTempo } from "../../src/js/core/rhythm-tempos.js";
import { createTimeline } from "../../src/js/shared/playback/timeline.js";

const read = (rhythm, meter) => readRhythmTempo(`X:1\nR:${rhythm}\nM:${meter}\nK:G\nG|`);

test("les jigs se comptent en noires pointées, les reels en blanches", () => {
  assert.deepEqual(read("jig", "6/8"), { family: "jig", beat: DOTTED });
  assert.deepEqual(read("Slip Jig", "9/8"), { family: "slip jig", beat: DOTTED });
  assert.deepEqual(read("reel", "C|"), { family: "reel", beat: HALF });
  assert.deepEqual(read("polka", "2/4"), { family: "polka", beat: QUARTER });
  assert.deepEqual(read("march", "6/8"), { family: "march", beat: DOTTED });
});

test("sans rythme connu, la mesure donne le tempo ; un « single reel » suit les reels", () => {
  assert.equal(read("", "6/8").family, "jig");
  assert.equal(read("air mystérieux", "3/4").family, "waltz");
  assert.equal(readRhythmTempo("K:C\nz8|").family, "reel");
  assert.equal(read("single reel", "4/4").family, "reel");
});

test("suite : la vitesse change à la frontière des deux morceaux", () => {
  const speeds = [1, 2];
  const timeline = createTimeline({
    starts: [0, 4],
    loopLength: 0,
    getSpeed: (index) => speeds[index],
  });
  assert.equal(timeline.advance(3, 1.5), 5);
  assert.equal(timeline.measure(3, 5), 1.5);
  assert.equal(timeline.advance(-1, 1), 0);
  assert.equal(timeline.getSpeedAt(4), 2);
});

test("en boucle, le premier morceau revient avec sa vitesse", () => {
  const speeds = [1, 2];
  const timeline = createTimeline({
    starts: [0, 4],
    loopLength: 6,
    getSpeed: (index) => speeds[index],
  });
  assert.equal(timeline.measure(3, 7), 3);
  assert.equal(timeline.advance(3, 3), 7);
});
