/** Notes posées au stylet dans des mesures préparées : écriture, corrections, mesures complétées. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  changeBar,
  deleteBlankMeasure,
} from "../../src/js/features/scores/editor/handwriting/bar-lines.js";
import { changeChosen } from "../../src/js/features/scores/editor/handwriting/change-chosen.js";
import { toItems } from "../../src/js/features/scores/editor/handwriting/pending-notes.js";
import { getStrokeKind } from "../../src/js/features/scores/editor/handwriting/stroke-kind.js";
import {
  completeMeasures,
  writeNotes,
} from "../../src/js/features/scores/editor/handwriting/write-notes.js";
import {
  appendBlankBars,
  createBlankBars,
  hasBlankBars,
} from "../../src/js/shared/music/blank-bars.js";

const METER = { num: 4, den: 4 };
const HEAD = "X:1\nL:1/8\nK:G";
const EIGHTH = [1, 8];
const NOTE = /(?:"[^"]*"|![^!]*!|\{[^}]*\}|[.~]|\(3)*[=^_]?[A-Ga-gxz][',]*(\d*)(\/?)/g;

/** Partition lue dans un texte simple. */
function read(music, { meter = METER, selection = null } = {}) {
  const abc = music.startsWith(HEAD) ? music : `${HEAD}\n${music}`;
  let inTriplet = 0;
  const notes = [...abc.matchAll(NOTE)]
    .filter(({ index }) => index > HEAD.length)
    .map(({ 0: text, 1: count, 2: half, index }) => {
      if (text.includes("(3")) inTriplet = 3;
      const ratio = inTriplet > 0 ? 2 / 3 : 1;
      inTriplet--;
      const length = (Number(count || 1) / (half ? 2 : 1) / 8) * ratio;
      const end = index + text.length;
      const isRest = /[xz]/.test(text);
      return { start: index, end, textStart: index, textEnd: end, length, isRest };
    });
  return { abc, notes, meter, selection, head: null };
}
/** Applique un résultat et ses suites, comme `session.js`. */
function apply(score, result) {
  const { meter } = score;
  const update = (from, { abc = from.abc, selection = from.selection }) => {
    const next = read(abc, { meter });
    const start = selection && next.notes.findIndex((note) => note.textEnd > selection.start);
    next.selection = selection && { start: next.notes[start].start, end: next.notes[start].end };
    return next;
  };
  let written = update(score, result);
  const followUps = [...(result.followUps || [])];
  while (followUps.length) {
    const next = followUps.shift()(written);
    if (!next) continue;
    written = update(written, next);
    followUps.push(...(next.followUps || []));
  }
  return written;
}
const show = ({ abc }) => abc.replace(HEAD, "").trim().replace(/\s+/g, " ");
const showChosen = ({ abc, selection }) => selection && abc.slice(selection.start, selection.end);

/** Chaque mesure occupe cent unités de large. */
function listPlaces({ abc, notes }) {
  const bars = [...abc.slice(HEAD.length).matchAll(/\|\]?/g)].map(({ 0: text, index }, order) => ({
    x: (order + 1) * 100,
    position: HEAD.length + index + text.length,
    isBar: true,
  }));
  const counts = {};
  const written = notes.flatMap((note, index) => {
    if (abc.slice(note.start, note.end).includes("x")) return [];
    const bar = bars.filter(({ position }) => position <= note.start).length;
    counts[bar] = (counts[bar] || 0) + 1;
    return [{ x: bar * 100 + counts[bar] * 5, index, position: note.textEnd }];
  });
  return [...written, ...bars].sort((a, b) => a.x - b.x);
}
const note = (x, pitch = 4, more = {}) => ({
  ...{ line: 0, x, pitch, accidental: "", length: EIGHTH, isFree: true },
  ...more,
});
/** Place dans la mesure `bar`, après ce qui est écrit. */
const many = (bar, count, more) =>
  Array.from({ length: count }, (_, index) => note(bar * 100 + 50 + index, 4, more));

const BARS = createBlankBars([4, 4], { count: 4 });
/** Chaque geste est une suite de notes posées, séparée de la suivante par une pause. */
function write(score, ...gestures) {
  let written = typeof score === "string" ? read(score) : score;
  const begun = new Set();
  for (const { pending = [], erased = [], isAuto = true, ...choice } of gestures) {
    const items = toItems(pending);
    const wanted = { erased, isAuto, ...choice };
    const { result, numbers } = writeNotes(written, items, listPlaces(written), wanted);
    const left = [...begun].filter((number) => !numbers.includes(number));
    if (isAuto) result.followUps.push(...completeMeasures(left));
    written = apply(written, result);
    for (const number of numbers) begun.add(number);
  }
  return written;
}
const BLANK = "x x x x x x x x";

test("mesures préparées : autant de places libres que de croches", () => {
  assert.equal(createBlankBars([6, 8], { count: 2 }).trim(), "x x x x x x | x x x x x x |]");
  const five = createBlankBars([2, 4], { count: 5, hasPickup: true });
  assert.equal(five.split("\n")[0], "x x | x x x x | x x x x | x x x x | x x x x |");
  assert.equal(createBlankBars([6, 8], { count: 1, hasPickup: true }).slice(0, 4), "x | ");
  const longer = appendBlankBars("K:G\nG8 |]\n", [4, 4], { count: 1 });
  assert.equal(longer, `K:G\nG8 |\n${BLANK} |]\n`);
  assert.equal(appendBlankBars("K:G\nG8 :|", [4, 4], { count: 1 }), `K:G\nG8 :|\n${BLANK} |]\n`);
  assert.ok(hasBlankBars("K:G\nG4 x x x x |"));
  assert.ok(!hasBlankBars("T:Max\nK:G\nG8 |"));
});

test("les notes sont des croches ; la mesure garde sa durée", () => {
  const score = write(BARS, { pending: many(0, 3) });
  assert.equal(show(score), `GGG x x x x x | ${BLANK} | ${BLANK} | ${BLANK} |]`);
  assert.equal(
    show(write(BARS, { pending: [...many(0, 8), ...many(1, 8)] })),
    `GGGG GGGG | GGGG GGGG | ${BLANK} | ${BLANK} |]`,
  );
});

test("une durée choisie ne sert qu'à sa note ; les places libres suivent", () => {
  const dotted = note(51, 5, { length: [3, 8], isFree: false });
  const score = write(BARS, { pending: [note(50), dotted, note(52)] });
  assert.ok(show(score).startsWith("G A3 G x x x |"));
});

test("passer à la mesure suivante complète la précédente", () => {
  const fill = (count) =>
    show(write(BARS, { pending: many(0, count) }, { pending: many(1, 1) })).split(" |")[0];
  assert.equal(fill(4), "G2 G2 G2 G2");
  assert.equal(fill(2), "G4 G4");
  assert.equal(fill(1), "G8");
  assert.equal(fill(6), "G2 GG G2 GG");
  assert.equal(fill(7), "GGGG G2 GG");
  const inside = [note(50, 4, { length: [3, 8], isFree: false }), ...many(0, 4).slice(1)];
  const score = write(BARS, { pending: inside }, { pending: many(1, 1) });
  assert.ok(show(score).startsWith("G3 G G2 G2 |"));
});

test("sans Auto, rien n'est complété", () => {
  const score = write(
    BARS,
    { pending: many(0, 2), isAuto: false },
    { pending: many(1, 1), isAuto: false },
  );
  assert.ok(show(score).startsWith("GG x x x x x x | G x"));
});

test("arrêter d'écrire complète la dernière mesure du morceau, pas une mesure en cours", () => {
  const finish = (score, number) =>
    show(apply(score, { followUps: completeMeasures([number], { isOver: true }) }));
  const two = createBlankBars([4, 4], { count: 2 });
  assert.equal(finish(write(two, { pending: many(1, 2) }), 1), `${BLANK} | G4 G4 |]`);
  assert.equal(finish(write(two, { pending: many(0, 2) }), 0), `GG x x x x x x | ${BLANK} |]`);
});

test("levée : elle reste courte, et peut s'allonger", () => {
  const bars = createBlankBars([4, 4], { count: 1, hasPickup: true });
  const fill = (count) =>
    show(write(bars, { pending: many(0, count) }, { pending: many(1, 1) })).split(" |")[0];
  assert.equal(fill(1), "G");
  assert.equal(fill(2), "GG");
  assert.equal(fill(3), "GGG");
});

test("la dernière mesure d'une partie finit par une note longue", () => {
  const bars = createBlankBars([6, 8], { count: 9 });
  const score = read(bars, { meter: { num: 6, den: 8 } });
  const written = write(
    score,
    { pending: many(0, 4) },
    { pending: many(7, 4) },
    { pending: many(8, 1) },
  );
  const measures = show(written).split(" | ");
  assert.equal(measures[0], "G2 G G2 G");
  assert.equal(measures[7], "GGG G3");
});

test("effacer laisse une place libre ; une note de trop réajuste la mesure", () => {
  const score = read("G2 A2 B2 c2 | G8 |");
  assert.equal(show(write(score, { erased: [3] })), "G2 A2 B2 x x | G8 |");
  assert.equal(show(write(score, { erased: [4] })), `G2 A2 B2 c2 | ${BLANK} |`);
  const more = write(score, { pending: [note(7, 5)] });
  const [first, second] = show(more).split(" | ");
  const total = read(first).notes.reduce((sum, { length }) => sum + length, 0);
  assert.equal(total, 1);
  assert.equal(second, "G8 |");
});

test("altération, silence, triolet, ornements", () => {
  const first = (...pending) => show(write(BARS, { pending })).split(" x ")[0];
  assert.equal(first(note(50, 4, { accidental: "^" }), note(51, 0, { isRest: true })), "^G z");
  const group = {};
  assert.equal(first(...many(0, 3, { group })), "(3GGG");
  assert.equal(first(...many(0, 2, { group })), "GG");
  const play = (action, value) => first(note(50, 4, { ornaments: [{ action, value }] }));
  assert.equal(play("toggleRoll"), "~G");
  assert.equal(play("toggleGrace", "cut"), "{B}G");
  assert.equal(play("toggleMark", "trill"), "!trill!G");
});

test("la note touchée reste choisie, même si une mesure d'avant change", () => {
  const pending = many(1, 2);
  const begun = write(BARS, { pending: many(0, 2) }, { pending, chosen: null });
  assert.equal(showChosen(begun), "G");
  const [, second] = pending;
  second.pitch = 5;
  const chosen = write(BARS, { pending: many(0, 2) }, { pending, chosen: second });
  assert.equal(showChosen(chosen), "A");
  const kept = write("G2 A2 B2 c2 | G8 |", { pending: [note(7, 5)], chosenIndex: 3 });
  assert.match(showChosen(kept), /^c/);
});

/** Choisit la note `index` et appuie sur des boutons. */
function press(music, index, picks, isAuto = true) {
  const score = typeof music === "string" ? read(music) : music;
  const { start, end } = score.notes[index];
  score.selection = { start, end };
  return apply(score, changeChosen(score, picks, { isAuto }));
}
const pick = (action, value) => ({ action, value });

test("les boutons changent la note choisie, qui le reste", () => {
  const dotted = press("G2 A2 B2 c2 | G8 |", 0, [pick("toggleDot")]);
  assert.equal(show(dotted), "G3 A B2 c2 | G8 |");
  assert.equal(showChosen(dotted), "G3");
  const quarter = press(`GABc x x x x | ${BLANK} |`, 1, [pick("setLength", "1/4")]);
  assert.equal(show(quarter), `G A2 Bc x x x | ${BLANK} |`.replace("A2 Bc", "A2 B c"));
  const both = [pick("setLength", "1/4"), pick("toggleDot"), pick("toggleRoll")];
  assert.ok(show(press(`G x x x x x x x | G8 |`, 0, both)).startsWith("~G3 x x x x x |"));
  const shorter = press("G4 A4 | G8 |", 0, [pick("setLength", "1/4")], false);
  assert.equal(show(shorter), "G2 A4 x x | G8 |");
});

test("la même altération deux fois l'enlève ; un silence garde la durée", () => {
  const sharp = press("G2 A2 B2 c2 |", 1, [pick("setAccidental", "^")]);
  assert.equal(show(sharp), "G2 ^A2 B2 c2 |");
  assert.equal(show(press(sharp, 1, [pick("setAccidental", "^")])), "G2 A2 B2 c2 |");
  assert.equal(show(press("G2 A2 B2 c2 |", 1, [pick("toggleRest")])), "G2 z2 B2 c2 |");
});

test("toucher une barre passe de simple à reprise", () => {
  const next = (abc) => changeBar({ abc }, { start: 0, position: abc.length }).abc;
  assert.deepEqual(["| ", ":| ", "|: ", ":|: ", "|]"].map(next), [
    ":| ",
    "|: ",
    ":|: ",
    "|| ",
    ":|",
  ]);
});

test("griffonner une mesure vide l'enlève, jamais une mesure écrite", () => {
  const score = read(`G8 | ${BLANK} | A8 |]`);
  const [, first, second] = listPlaces(score).filter(({ isBar }) => isBar);
  const { position } = listPlaces(score).filter(({ isBar }) => isBar)[0];
  assert.equal(show(read(deleteBlankMeasure(score, position).abc)), "G8 | A8 |]");
  assert.equal(deleteBlankMeasure(score, first.position), null);
  assert.equal(deleteBlankMeasure(score, second.position), null);
});

test("viser ou griffonner", () => {
  const getKind = (points, size) =>
    getStrokeKind(points, { width: size, height: size }, { gap: 20 });
  const zigzag = [
    [50, 140],
    [90, 130],
    [52, 145],
    [92, 135],
    [55, 150],
  ];
  assert.equal(getKind(zigzag, 42), "scribble");
  assert.equal(getKind(zigzag.slice(0, 1), 0), "note");
});
