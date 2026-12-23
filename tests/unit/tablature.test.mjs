/** Tablatures : numéros de boutons et rythme dessiné sous les chiffres. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { describeRhythm } from "../../src/js/features/tablature/model/rhythm-signs.js";

// Ce que les ponts demandent à l'ancien code.
Object.assign(globalThis, {
  DGT: {},
  DGQ: [],
  DGQG: [],
  DGQS: {},
  PCI: { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
  keyParse: (key) => key.trim(),
  keyFifths: (key) => key,
  // Ré majeur (fa# et do#) ou do majeur.
  spellMap: (key) =>
    key === "D"
      ? { 1: "C", 2: "D", 4: "E", 6: "F", 7: "G", 9: "A", 11: "B" }
      : { 0: "C", 2: "D", 4: "E", 5: "F", 7: "G", 9: "A", 11: "B" },
});
const { listNotes } = await import("../../src/js/features/tablature/model/abc-notes.js");
const { addButtonNumbers } =
  await import("../../src/js/features/tablature/model/button-numbers.js");
const { listButtons } = await import("../../src/js/features/tablature/model/buttons.js");

const pitches = (music, key = "D") =>
  listNotes(`X:1\nT:Air\nK:${key}\n${music}`).map(({ pitch }) => pitch);

test("notes : altérations de la clé, écrites, et annulées à la barre de mesure", () => {
  assert.deepEqual(pitches("F ^G G|G =F"), [66, 68, 68, 67, 65]);
  assert.deepEqual(pitches("C, c c'", "C"), [48, 72, 84]);
});

test("notes : une liaison ne compte qu'une fois, un accord donne sa première note", () => {
  assert.deepEqual(pitches("D2-D2 D"), [62, 62]);
  assert.deepEqual(pitches("[DFA]2 z2 A"), [62, 69]);
});

test("notes : textes, ornements, petites notes et paroles sont ignorés", () => {
  assert.deepEqual(
    pitches('"Am"A !trill!B {gfg}A [K:D] [1 D % fin A\nw: ABC\nE'),
    [69, 71, 69, 62, 64],
  );
  assert.deepEqual(listNotes("ABC sans tonalité"), []);
});

test("boutons : dix par rang d'accordéon, vingt pour le concertina, deux sens chacun", () => {
  assert.equal(listButtons("dg").length, 40);
  assert.equal(listButtons("cg").length, 40);
  assert.deepEqual(listButtons("gtr"), []);
});

test("boutons : poussé, tiré entre parenthèses, note absente", () => {
  const abc = "K:D\nDEF ^G,,,";
  assert.equal(addButtonNumbers(abc, "dg"), `K:D\n"_2"D"_(2)"E"_(1')"F "_?"^G,,,`);
  assert.equal(addButtonNumbers(abc, "man"), abc);
  assert.equal(addButtonNumbers("K:D\n", "dg"), "K:D\n");
});

const HEIGHTS = { top: 0, bottom: 12 };
const note = (x, duration, group = -1) => ({ x, duration, group });

test("rythme : rien sous une ronde, demi-hampe d'une blanche, point", () => {
  assert.deepEqual(describeRhythm([note(5, 1), note(10, 0.5), note(20, 0.375)], HEIGHTS), {
    stems: ["M10 0V6", "M20 0V12"],
    beams: [],
    dots: [{ x: 23.5, y: 10 }],
  });
});

test("rythme : crochets d'une croche seule, ligatures dans un groupe", () => {
  assert.deepEqual(describeRhythm([note(10, 0.0625)], HEIGHTS).stems, [
    "M10 0V12",
    "M10 12l4 -4",
    "M10 8.5l4 -4",
  ]);
  const group = [note(0, 0.1875, 0), note(10, 0.0625, 0), note(20, 0.125, 1)];
  const { beams } = describeRhythm(group, HEIGHTS);
  assert.deepEqual(beams, ["M0 12H10", "M10 8.5h-5"]);
});
