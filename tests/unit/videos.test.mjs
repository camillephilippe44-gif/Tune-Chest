/** Vidéos à travailler : boucle A-B, et collection de liens (src/js/features/videos/). */
import "./setup.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import * as loops from "../../src/js/features/videos/practice/loop.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import * as videos from "../../src/js/features/videos/online/collection.js";

beforeEach(() => {
  delete getCatalogue().mySets;
});

test("boucle : A puis B la lance ; B avant A est refusé", () => {
  const started = loops.setStart(loops.EMPTY, 12);
  assert.ok(!loops.isComplete(started));
  assert.equal(loops.setEnd(started, 11), null);
  const loop = loops.setEnd(started, 20);
  assert.deepEqual(loop, { a: 12, b: 20, on: true });
  assert.equal(loops.describe(loop), "A 0:12 → B 0:20");
  assert.deepEqual(loops.setStart(loop, 30), { a: 30, b: null, on: false });
});

test("boucle : on revient à la fin du passage, pas quand on est parti plus loin", () => {
  const loop = { a: 12, b: 20, on: true };
  assert.ok(!loops.isPast(loop, 19.9));
  assert.ok(loops.isPast(loop, 20));
  assert.ok(!loops.isPast(loop, 60));
  assert.ok(!loops.isPast({ ...loop, on: false }, 20));
});

test("collection : une vidéo YouTube n’y est qu’une fois, quelle que soit l’adresse", () => {
  const id = videos.addMyVideo("https://youtu.be/abcdefghijk", "Un reel");
  assert.equal(videos.addMyVideo("https://www.youtube.com/watch?v=abcdefghijk&t=3", "Autre"), id);
  videos.changeMyVideo(id, { sp: 0.7 });
  const [video, ...others] = videos.listMyVideos();
  assert.equal(others.length, 0);
  assert.equal(video.n, "Un reel");
  assert.equal(video.sp, 0.7);
  videos.removeMyVideo(id);
  assert.deepEqual(videos.listMyVideos(), []);
  assert.ok(!getCatalogue().mySets["video/abcdefghijk"]);
});
