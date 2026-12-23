/** Théorie des accords (src/js/core/chords/) : lecture des noms, nom d'un diagramme, positions. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  getKnownFingerings,
  isInstrument,
  listPositions,
  nameChord,
  parseChord,
  readFrets,
  writeFrets,
} from "../../src/js/core/chords/index.js";

/** « fondamentale:intervalles:basse:type ». */
function describe(name) {
  const { root, intervals, bass, type } = parseChord(name);
  return [root, intervals.join(","), bass, type].join(":");
}
/** `[[entrée, résultat attendu]]`. */
function check(read, cases) {
  for (const [input, expected] of cases) assert.equal(read(input), expected, String(input));
}

test("instruments", () => {
  for (const id of ["std", "dad", "man", "bzke", "bzk", "bzka"]) assert.ok(isInstrument(id), id);
  assert.ok(!isInstrument("flute"));
});

test("noms d'accords", () => {
  check(describe, [
    ["C", "0:0,4,7:0:"],
    ["Cm7", "0:0,3,7,10:0:m7"],
    ["Bbmaj7", "10:0,4,7,11:10:maj7"],
    ["F#m7b5", "6:0,3,6,10:6:m7b5"],
    ["G7sus4", "7:0,5,7,10:7:7sus4"],
    ["D/F#", "2:0,4,7:6:"],
    ["A7(b9)", "9:0,1,4,7,10:9:7b9"],
    ["Cadd9", "0:0,2,4,7:0:add9"],
    ["E5", "4:0,7:4:5"],
  ]);
});

test("autres écritures acceptées", () => {
  check(describe, [
    ["Dmin", "2:0,3,7:2:m"],
    ["Dø", "2:0,3,6,10:2:m7b5"],
    ["C°7", "0:0,3,6,9:0:dim7"],
    ["Ebdim7", "3:0,3,6,9:3:dim7"],
    ["G69", "7:0,2,4,7,9:7:6/9"],
  ]);
});

test("noms refusés", () => {
  check(parseChord, [
    ["Hm", null],
    ["", null],
    [null, null],
  ]);
});

test("nom automatique d'un diagramme", () => {
  check(
    (frets) => nameChord(readFrets(frets), "std"),
    [
      ["x32010", "C"],
      ["320003", "G"],
      ["022100", "E"],
      ["x02210", "Am"],
      ["x02020", "A7"],
      ["x02010", "Am7"],
      ["xxxxxx", ""],
    ],
  );
  assert.equal(nameChord([0, 0, 0, 0, 0, 0], "dad"), "Dsus4");
  assert.equal(nameChord([2, 0, 0, 2], "man"), "D");
});

test("la première position proposée est la position courante", () => {
  const getFirst = (instrument) => (name) => writeFrets(listPositions(name, instrument)[0]);
  check(getFirst("std"), [
    ["G", "320003"],
    ["C", "x32010"],
    ["D", "xx0232"],
    ["Em", "022000"],
    ["Am", "x02210"],
    ["F", "133211"],
    ["Bm", "x24432"],
    ["A7", "x02020"],
  ]);
  check(getFirst("man"), [
    ["G", "0023"],
    ["D", "2002"],
  ]);
  check(getFirst("dad"), [["D", "000204"]]);
});

test("chaque position porte bien le nom demandé", () => {
  for (const name of ["D", "Am7", "F#m", "Bb"]) {
    for (const frets of listPositions(name, "std").slice(0, 5)) {
      assert.equal(nameChord(frets, "std"), name);
    }
  }
});

test("un accord inconnu n'a aucune position", () => {
  assert.equal(listPositions("Xyz", "std").length, 0);
});

test("doigtés du dictionnaire : celui de l'accord le plus simple", () => {
  const fingerings = getKnownFingerings();
  assert.equal(fingerings["x32010"], "032010");
  assert.equal(fingerings["320003"], "320004");
});
