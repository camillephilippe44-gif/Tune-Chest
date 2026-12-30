/** Noms des titres, ordre des pages et gestes du Live (src/js/features/songs/live/). */
import "./setup.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { chooseLayout, listColumnCounts } from "../../src/js/features/songs/live/fit-plan.js";
import * as names from "../../src/js/features/songs/live/live-names.js";
import { liveSettings } from "../../src/js/features/songs/live/live-settings.js";
import { getScrollAt, getSecondsAt } from "../../src/js/features/songs/live/scroll-plan.js";
import * as sequence from "../../src/js/features/songs/live/sequence.js";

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

test("tonalités et capos : seulement ce que j'ai choisi", () => {
  const line = { subParts: [{ key: "D" }, { key: "Em", capo: 2 }] };
  const keys = { showsKeys: true };
  const both = { showsKeys: true, showsCapos: true };
  assert.equal(names.describePlayedKeys(line, {}), "");
  assert.equal(names.describePlayedKeys(line, keys), "D / Em");
  assert.equal(names.describePlayedKeys({ songKey: { key: "G", capo: 3 } }, keys), "G");
  assert.equal(names.describePlayedKeys(line, both), "D / Em (capo 2)");
  assert.equal(names.describePlayedKeys(line, { showsCapos: true }), "– / capo 2");
  assert.equal(names.describePlayedKeys({ songKey: null }, both), "");
});

/** Écran de 700 px de haut ; `lines` vers, qui prennent deux lignes si on les coupe. */
const createLyricsPage = (lines) => (layout) => {
  const height = lines * layout.lyricsSize * 1.2 * (layout.isWrapped ? 2 : 1);
  return height / layout.columns <= 700;
};

test("tout sur un écran : la plus grande taille qui tient, et des colonnes si elles aident", () => {
  const phone = { width: 354, widest: 18 };
  const short = chooseLayout(phone, listColumnCounts(phone), createLyricsPage(12));
  assert.equal(short.columns, 1);
  assert.ok(short.lyricsSize > 19 && short.lyricsSize * 18 <= 354, "la largeur décide");
  const tablet = { width: 1144, widest: 18 };
  const long = chooseLayout(tablet, listColumnCounts(tablet), createLyricsPage(50));
  assert.ok(long.columns > 1 && long.lyricsSize > 18);
  assert.equal(chooseLayout(phone, [1], createLyricsPage(400)), null, "trop long : la page défile");
});

test("une grille ne se met en colonnes que si l'écran est assez large", () => {
  assert.deepEqual(listColumnCounts({ width: 354, hasGrids: true }), [1]);
  assert.deepEqual(listColumnCounts({ width: 700, hasGrids: true }), [1, 2]);
  assert.deepEqual(listColumnCounts({ width: 354 }), [1, 2]);
});

const S = sequence.SUMMARY;

test("alterné : la setlist revient entre deux titres choisis", () => {
  assert.deepEqual(sequence.orderPages([1, 4], { isAlternating: true }), [S, 1, S, 4, S]);
  assert.deepEqual(sequence.orderPages([], { isAlternating: true }), [S]);
});

test("alterné : deux titres qui se suivent s'enchaînent, sauf si l'on revient à la setlist", () => {
  const order = (summaryAfter) =>
    sequence.orderPages([1, 2, 3, 6], { isAlternating: true, summaryAfter });
  assert.deepEqual(order(), [S, 1, 2, 3, S, 6, S]);
  assert.deepEqual(order(2), [S, 1, 2, S, 3, S, 6, S]);
  assert.equal(sequence.findPosition(order(2), { title: 2, isOnSummary: true }), 3);
});

test("à la suite : la setlist se place après le titre d'où l'on revient", () => {
  const order = (summaryAfter) => sequence.orderPages([1, 4, 6], { summaryAfter });
  assert.deepEqual(order(), [S, 1, 4, 6]);
  assert.deepEqual(order(4), [1, 4, S, 6]);
  assert.deepEqual(order(5), [1, 4, S, 6]);
  assert.deepEqual(order(6), [1, 4, 6, S]);
});

test("titre joué et titre suivant, de part et d'autre de la setlist", () => {
  const order = [S, 1, S, 4, S];
  assert.deepEqual(sequence.findNeighbours(order, 0), { previous: undefined, next: 1 });
  assert.deepEqual(sequence.findNeighbours(order, 2), { previous: 1, next: 4 });
  assert.deepEqual(sequence.findNeighbours(order, 4), { previous: 4, next: undefined });
});

test("la setlist montre tout ce qui se joue avant la prochaine page", () => {
  // Suite, chanson, deux suites, chanson, suite : seules les chansons s'ouvrent.
  assert.deepEqual(sequence.listComing({ next: 1 }, 6), [0]);
  assert.deepEqual(sequence.listComing({ previous: 1, next: 4 }, 6), [2, 3]);
  assert.deepEqual(sequence.listComing({ previous: 4 }, 6), [5]);
  assert.deepEqual(sequence.listComing({ next: 0 }, 6), [0]);
  assert.deepEqual(sequence.listComing({ previous: 1, next: 2 }, 6), [2]);
  assert.deepEqual(sequence.listComing({ previous: 5 }, 6), []);
});

test("on reprend au même endroit, même si le titre n'est plus choisi", () => {
  const order = [S, 1, S, 4, S];
  const find = (title, isOnSummary) => sequence.findPosition(order, { title, isOnSummary });
  assert.equal(find(-1, true), 0);
  assert.equal(find(4, false), 3);
  assert.equal(find(1, true), 2);
  assert.equal(find(3, false), 2);
  assert.equal(find(4, true), 4);
});

test("selon la durée : la page attend, suit la ligne chantée, et repart d'où on la met", () => {
  const song = { top: 100, height: 2000, screen: 800, duration: 200 };
  assert.ok(getScrollAt(0, song) < 0, "rien ne bouge au début");
  assert.equal(getScrollAt(100, song), 100 + 1000 - 280);
  assert.equal(getSecondsAt(getScrollAt(100, song), song), 100);
  assert.equal(getSecondsAt(0, { ...song, top: 500 }), 0);
});
