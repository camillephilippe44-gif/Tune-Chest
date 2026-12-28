/** Durée d'une setlist : titres, présentations, pauses (src/js/features/setlists/duration/). */
import assert from "node:assert/strict";
import test from "node:test";
import { measureSetlist } from "../../src/js/features/setlists/duration/total.js";
import {
  describeLongDuration,
  formatDuration,
  toSeconds,
} from "../../src/js/shared/duration/duration.js";

const title = (num, duration, isChained = false) => ({ k: "z", num, duration, isChained });
const PAUSE = { k: "t", duration: 0 };

test("durées lues et écrites", () => {
  assert.equal(formatDuration(245), "4:05");
  assert.equal(formatDuration(0), "");
  assert.equal(toSeconds("4", "75"), 299);
  assert.equal(describeLongDuration(4350), "1 h 13");
  assert.equal(describeLongDuration(3600), "1 h 00");
  assert.equal(describeLongDuration(3590), "1 h 00");
  assert.equal(describeLongDuration(270), "4 min 30 s");
  assert.equal(describeLongDuration(120), "2 min");
  assert.equal(describeLongDuration(0), "0 s");
});

test("durée totale : 30 secondes de présentation entre les titres, sauf enchaînés", () => {
  const lines = [title(1, 200), title(2, 100), PAUSE, title(3, 0), title(4, 60, true)];
  const setlist = { items: lines.map(() => ({})) };
  assert.deepEqual(measureSetlist(setlist, lines), { total: 420, spoken: 60, missing: 1 });
  const quick = measureSetlist({ ...setlist, pr: 0 }, lines);
  assert.equal(quick.spoken, 0);
});

test("une chanson se présente plus longtemps, et chaque durée se règle", () => {
  const song = { k: "c", tag: "chanson", num: 2, duration: 100 };
  const tuneInSongs = { ...song, tag: "reel" };
  const spoken = (setlist, line) =>
    measureSetlist({ items: [{}, {}], ...setlist }, [title(1, 100), line]).spoken;
  assert.equal(spoken({}, song), 120);
  assert.equal(spoken({ prs: 90 }, song), 90);
  assert.equal(spoken({ pr: 10 }, song), 120);
  assert.equal(spoken({ prs: 90 }, tuneInSongs), 30);
  assert.equal(spoken({ items: [{}, { tr: 5 }] }, song), 5);
});

test("une présentation sur l'intro n'ajoute pas de temps, sauf si on lui en donne", () => {
  const lines = [title(1, 100), { ...title(2, 100), isOnIntro: true }];
  assert.equal(measureSetlist({ items: [{}, {}] }, lines).total, 200);
  assert.equal(measureSetlist({ items: [{}, { tr: 40 }] }, lines).total, 240);
});

test("une présentation peut avoir sa propre durée, et une pause aussi", () => {
  const lines = [title(1, 100), { k: "t", duration: 600 }, title(2, 100)];
  const setlist = { pr: 20, items: [{ tr: 40 }, {}, { tr: 0 }] };
  assert.deepEqual(measureSetlist(setlist, lines), { total: 840, spoken: 40, missing: 0 });
});
