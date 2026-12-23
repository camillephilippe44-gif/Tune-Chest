/** Dictaphone : coupures du micro et copie de secours (js/features/recorder/capture/). */
import assert from "node:assert/strict";
import { test } from "node:test";

const load = (name) => import(`../../src/js/features/recorder/capture/${name}.js`);
const { createSilenceWatch } = await load("silence-watch");
const { isAbandoned, joinPieces } = await load("rescue-pieces");

test("une coupure est annoncée quand le son revient, avec sa durée", () => {
  const cuts = [];
  const watch = createSilenceWatch(0, (seconds) => cuts.push(seconds));
  watch.hear(100);
  watch.hear(2000);
  assert.deepEqual(cuts, []);
  assert.equal(watch.isCut(4000), false);
  assert.equal(watch.isCut(6000), true);
  watch.hear(47000);
  assert.deepEqual(cuts, [45]);
  assert.equal(watch.isCut(47100), false);
});

test("le micro coupé est relancé à intervalles, et le compte repart quand le son revient", () => {
  const watch = createSilenceWatch(0, () => {});
  assert.equal(watch.shouldRetry(2000), false);
  assert.equal(watch.shouldRetry(4000), true);
  assert.equal(watch.shouldRetry(5000), false);
  assert.equal(watch.shouldRetry(8000), true);
  assert.equal(watch.getRetryCount(), 2);
  watch.hear(9000);
  assert.equal(watch.getRetryCount(), 0);
});

test("une pause voulue n'est pas une coupure", () => {
  const cuts = [];
  const watch = createSilenceWatch(0, (seconds) => cuts.push(seconds));
  watch.restart(60000);
  watch.hear(60100);
  assert.deepEqual(cuts, []);
});

const piece = (recording, order, seconds, savedAt) => ({
  id: `${recording}-${order}`,
  recording,
  order,
  seconds,
  savedAt,
  name: `Essai ${recording}`,
  bytes: `octets${order}`,
});

test("les morceaux de secours sont remis dans l'ordre, un enregistrement à la fois", () => {
  const pieces = [piece("a", 10, 50, 900), piece("b", 0, 5, 100), piece("a", 2, 15, 300)];
  const [first, second] = joinPieces(pieces);
  assert.equal(first.id, "b");
  assert.deepEqual(second.parts, ["octets2", "octets10"]);
  assert.deepEqual(second.pieceIds, ["a-2", "a-10"]);
  assert.equal(second.seconds, 50);
});

test("un enregistrement encore alimenté n'est pas abandonné", () => {
  assert.equal(isAbandoned({ savedAt: 1000 }, 20000), false);
  assert.equal(isAbandoned({ savedAt: 1000 }, 90000), true);
});
