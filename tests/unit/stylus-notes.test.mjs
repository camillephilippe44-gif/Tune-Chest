/** Notes posées au stylet : gestes, écriture en ABC, corrections, barres. */
import assert from "node:assert/strict";
import test from "node:test";
import { createAutoRhythm } from "../../src/js/features/scores/editor/handwriting/auto-rhythm.js";
import {
  changeBar,
  correctWritten,
  reopenLastBar,
} from "../../src/js/features/scores/editor/handwriting/correct-written.js";
import { locate, toItems } from "../../src/js/features/scores/editor/handwriting/pending-notes.js";
import { getStrokeKind } from "../../src/js/features/scores/editor/handwriting/stroke-kind.js";
import { writeMusic } from "../../src/js/features/scores/editor/handwriting/write-music.js";

const METER = { num: 4, den: 4 };
const HEAD = "X:1\nL:1/8\nK:G";
const EIGHTH = [1, 8];
const QUARTER = [1, 4];

/** Partition lue dans un texte simple : notes, durées, `(3` non comptés. */
function read(abc) {
  const start = abc.indexOf("K:G") + 3;
  const notes = [...abc.matchAll(/(\(3)?[=^_]?[A-Ga-gz]\d?/g)]
    .filter(({ index }) => index >= start)
    .map(({ 0: text, index }) => {
      const length = Number(/\d$/.exec(text.replace("(3", ""))?.[0] || 1) / 8;
      const end = index + text.length;
      return { start: index, end, textStart: index, textEnd: end, length };
    });
  return { abc, notes, meter: METER, selection: null, head: null };
}
/** Applique un résultat et ses suites, comme `session.js`. */
function apply(score, result) {
  let written = { ...read(result.abc ?? score.abc), selection: result.selection };
  const followUps = [...(result.followUps || [])];
  while (followUps.length) {
    const next = followUps.shift()(written);
    if (!next) continue;
    written = { ...read(next.abc), selection: next.selection };
    followUps.push(...(next.followUps || []));
  }
  return written.abc.replace(HEAD, "").trim().replace(/ +/g, " ");
}
const listPlaces = ({ abc, notes }) => {
  const bars = [...abc.matchAll(/\|/g)].map(({ index }) => ({
    ...{ x: index, start: index, position: index + 1, isBar: true },
  }));
  const written = notes.map(({ start, textEnd }) => ({ x: start, start, position: textEnd }));
  return [...written, ...bars].sort((a, b) => a.x - b.x);
};
const AFTER = 1000;
const note = (x, pitch, length, more = {}) => ({
  ...{ kind: "note", line: 0, x: AFTER + x, pitch, accidental: "", length },
  ...more,
});
function write(music, pending, changes) {
  const score = read(HEAD + (music ? `\n${music}` : ""));
  return apply(score, writeMusic(score, toItems(pending), listPlaces(score), changes));
}

test("seize croches : reliées par quatre, barres à leur place", () => {
  const sixteen = Array.from({ length: 16 }, (_, index) => note(index, 4, EIGHTH));
  assert.equal(write("", sixteen), "GGGG GGGG | GGGG GGGG |");
});

test("en deux fois, les croches de la mesure commencée se relient aussi", () => {
  assert.equal(write("G4 GG", [note(1, 4, EIGHTH), note(2, 4, EIGHTH)]), "G4 GGGG |");
});

test("silence, altération, point, triolet, barre tracée", () => {
  const rest = note(1, 0, QUARTER, { kind: "rest" });
  const sharp = note(2, 4, [3, 8], { accidental: "^" });
  assert.equal(write("", [rest, sharp]), "z2 ^G3");
  const group = {};
  const three = [4, 5, 6].map((pitch, index) => note(index, pitch, EIGHTH, { group }));
  assert.equal(write("", three), "(3GAB");
  assert.equal(write("", three.slice(0, 2)), "GA");
  const bar = { kind: "bar", line: 0, x: AFTER + 2 };
  assert.equal(write("", [note(1, 4, QUARTER), bar, note(3, 5, QUARTER)]), "G2 | A2");
});

const choice = (more) => ({ length: EIGHTH, ...more });
function correct(music, index, options) {
  const score = read(`${HEAD}\n${music}`);
  return apply(score, correctWritten(score, index, { steps: 0, pitch: 4, ...options }));
}

test("toucher une note écrite lui donne la durée ou le signe ; la glisser, la hauteur", () => {
  assert.equal(correct("G2 A2 B2", 1, { choice: choice() }), "G2 A B2");
  assert.equal(correct("G2 A2 B2", 1, { choice: choice(), steps: 2 }), "G2 c2 B2");
  assert.equal(correct("G2 A2 B2", 1, { choice: choice({ accidental: "^" }) }), "G2 ^A2 B2");
  assert.equal(correct("G2 ^A2 B2", 1, { choice: choice({ accidental: "^" }) }), "G2 A2 B2");
  assert.equal(correct("G2 A2 B2", 1, { choice: choice({ isDotted: true }) }), "G2 A3 B2");
  assert.equal(correct("G2 z2 B2", 1, { choice: choice(), pitch: 5 }), "G2 A B2");
  assert.equal(correct("G2 A2 B2", 1, { choice: choice({ isRest: true }) }), "G2 z B2");
  assert.equal(correct("GAB c4", 0, { choice: choice({ isTriplet: true }) }), "(3GAB c4");
});

test("la dernière mesure se rouvre si une correction la raccourcit, pas une levée tracée", () => {
  assert.equal(correct("G2 A2 B2 c2 |", 3, { choice: choice() }), "G2 A2 B2 c");
  assert.equal(correct("G2 |", 0, { choice: choice() }), "G |");
  assert.equal(correct("G2 A2 B2 c2 | G2", 3, { choice: choice() }), "G2 A2 B2 c | G2");
  const score = read(`${HEAD}\nG8 |`);
  assert.equal(reopenLastBar(score, { abc: score.abc }).followUps[0](score), null);
});

test("toucher une barre passe de simple à reprise", () => {
  const next = (abc) => changeBar({ abc }, { start: 0, position: abc.length }).text;
  assert.deepEqual(
    ["| ", ":| ", "|: ", ":|: ", "||"].map(next),
    [":| ", "|: ", ":|: ", "|| ", "|"].map((text, index) => (index === 3 ? "|| " : text)),
  );
});

test("viser, tracer une barre, griffonner", () => {
  const staff = { top: 100, gap: 20 };
  const getKind = (points, options) => {
    const [across, down] = [0, 1].map((axis) => points.map((point) => point[axis]));
    const [left, right] = [Math.min(...across), Math.max(...across)];
    const [top, bottom] = [Math.min(...down), Math.max(...down)];
    const box = { left, right, top, bottom, width: right - left, height: bottom - top };
    return getStrokeKind(points, box, staff, options);
  };
  assert.equal(getKind([[50, 140]]), "note");
  assert.equal(
    getKind([
      [50, 140],
      [53, 128],
      [52, 135],
      [54, 131],
    ]),
    "note",
  );
  assert.equal(
    getKind([
      [50, 98],
      [52, 140],
      [49, 182],
    ]),
    "bar",
  );
  assert.equal(
    getKind([
      [50, 140],
      [90, 130],
      [52, 145],
      [92, 135],
      [55, 150],
    ]),
    "scribble",
  );
  // Grand et penché, courbé, de bas en haut, trop court d'un côté, très au-delà de la portée.
  const bars = [
    [50, 60, 75, 140, 95, 220],
    [50, 90, 70, 140, 48, 195],
    [60, 190, 52, 140, 50, 92],
    [50, 118, 52, 140, 53, 176],
    [40, 20, 60, 140, 80, 260],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of bars) {
    const points = [
      [x1, y1],
      [x2, y2],
      [x3, y3],
    ];
    assert.equal(getKind(points), "bar", points.join(" "));
  }
  // Une note tenue peut monter loin sans devenir une barre.
  const slide = [
    [50, 170],
    [52, 140],
    [51, 105],
  ];
  assert.equal(getKind(slide, { isHeld: true }), "note");
});

const auto = (x, pitch, more) => note(x, pitch, EIGHTH, { isFree: true, ...more });
const line = (x) => ({ kind: "bar", line: 0, x: AFTER + x });
/** Écrit en Auto ; chaque geste est une suite de notes posées, séparée de la suivante par une pause. */
function writeAuto(music, ...gestures) {
  const rhythm = createAutoRhythm();
  let score = read(HEAD + (music ? `\n${music}` : ""));
  for (const { pending = [], erased = [] } of gestures) {
    const places = listPlaces(score);
    const items = toItems(pending);
    const changes = erased.map((index) => {
      const { start, end, length } = score.notes[index];
      return { start, end, text: "", gained: -length, isErased: true };
    });
    const result = writeMusic(score, items, places, changes);
    const balances = rhythm.followWriting(score, locate(items, places), erased);
    result.followUps = [...(result.followUps || []), ...balances];
    score = read(`${HEAD}\n${apply(score, result)}`);
    rhythm.remember(score);
  }
  return score.abc.replace(HEAD, "").trim();
}
const many = (count) => Array.from({ length: count }, (_, index) => auto(index, 4));

test("Auto : le nombre de notes donne le rythme, quand la barre est tracée", () => {
  const close = (count) => writeAuto("", { pending: [...many(count), line(50)] });
  assert.equal(close(8), "GGGG GGGG |");
  assert.equal(close(4), "G2 G2 G2 G2 |");
  assert.equal(close(2), "G4 G4 |");
  assert.equal(close(1), "G8 |");
  assert.equal(close(6), "G2 GG G2 GG |");
  assert.equal(writeAuto("", { pending: many(8) }), "GGGG GGGG |");
});

test("Auto : la barre tracée après une pause, et deux mesures d'affilée", () => {
  const later = [{ pending: many(4) }, { pending: [line(60)] }];
  assert.equal(writeAuto("", ...later), "G2 G2 G2 G2 |");
  const second = [11, 12, 13, 14].map((x) => auto(x, 5));
  const two = [...many(2), line(10), ...second, line(20)];
  assert.equal(writeAuto("", { pending: two }), "G4 G4 | A2 A2 A2 A2 |");
  assert.equal(writeAuto("G4 G4 |", { pending: [auto(1, 5), line(2)] }), "G4 G4 | A8 |");
});

test("Auto : durées imposées, levée, silence", () => {
  const pickup = [note(0, 4, EIGHTH), line(1)];
  assert.equal(writeAuto("", { pending: pickup }), "G |");
  assert.equal(writeAuto("", { pending: [pickup[0]] }, { pending: [line(1)] }), "G |");
  const dotted = [note(0, 4, [3, 8]), ...many(4).slice(1), line(9)];
  assert.equal(writeAuto("", { pending: dotted }), "G3 G G2 G2 |");
  const rest = [auto(0, 4), auto(1, 4, { kind: "rest" }), line(9)];
  assert.equal(writeAuto("", { pending: rest }), "G4 z4 |");
});

test("Auto : ajouter ou effacer une note dans une mesure complète la remet juste", () => {
  const inside = { ...auto(0, 5), x: HEAD.length + 2.5 };
  const wanted = writeAuto("G2 A2 B2 c2 | G8 |", { pending: [inside] });
  const [first] = wanted.split("|");
  assert.equal(
    read(`${HEAD}\n${first}`).notes.reduce((sum, { length }) => sum + length, 0),
    1,
  );
  assert.ok(wanted.endsWith("| G8 |"));
  assert.equal(writeAuto("G2 A2 B2 c2 | G8 |", { erased: [3] }), "G2 A2 B4 | G8 |");
  assert.equal(writeAuto("G | G2 A2 B2 c2 |", { erased: [4] }), "G | G2 A2 B4 |");
});

test("Auto : un point ajouté sur une note écrite ajuste le reste de la mesure", () => {
  const score = read(`${HEAD}\nG2 A2 B2 c2 | G8 |`);
  const rhythm = createAutoRhythm();
  const dotted = choice({ isAuto: true, isFree: false, isDotted: true });
  const result = correctWritten(score, 0, { choice: dotted, steps: 0, pitch: 4 });
  const balances = rhythm.followCorrection(score, 0, { isLengthChosen: true });
  result.followUps = [...(result.followUps || []), ...balances];
  assert.equal(apply(score, result), "G3 A B2 c2 | G8 |");
});

test("quatre mesures par ligne, sans ligne vide, même écrites une par une", () => {
  const bar = { pending: [auto(0, 4), auto(1, 4), line(2)] };
  const abc = writeAuto("", ...Array.from({ length: 9 }, () => bar));
  assert.deepEqual(
    abc.split("\n").map((text) => text.split("|").length - 1),
    [4, 4, 1],
  );
});
