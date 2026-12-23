/** Harmonie : transposition d'une partition, accords écrits, accords d'une tonalité, grille automatique. */
import assert from "node:assert/strict";
import test from "node:test";
import { measureNovelty, listHeardChords } from "../../src/js/features/grids/harmony/avoid.js";
import { listCandidates, listScaleNotes } from "../../src/js/features/grids/harmony/candidates.js";
import { chooseChords } from "../../src/js/features/grids/harmony/choose-chords.js";
import { fitsMelody, listChordNotes } from "../../src/js/features/grids/harmony/coloring.js";
import { foldRepeats } from "../../src/js/features/grids/model/fold-repeats.js";
import { matchBars } from "../../src/js/features/grids/score/match-bars.js";
import {
  FLATS,
  readSymbols,
  SHARPS,
  transposeChord,
  writeSymbols,
} from "../../src/js/shared/music/chord-names.js";
import { listColorChords, listKeyChords } from "../../src/js/shared/music/key-chords.js";
import { parseKey } from "../../src/js/shared/music/keys.js";
import { transposeAbc } from "../../src/js/shared/music/transpose-abc.js";
import { getKeyLabel } from "../../src/js/shared/music/tune-keys.js";
import {
  extractChords,
  hasWrittenChords,
  removeWrittenChords,
} from "../../src/js/shared/music/written-chords.js";

const writeTune = (key, music) => `X:1\nT:Essai\nL:1/8\nK:${key}\n${music}`;

test("transposition : notes, octaves, accords et armure", () => {
  const { abc, s } = transposeAbc(writeTune("D", '"D"DFA "A7/C#"f^ga|'), { tonic: "G" });
  assert.equal(abc, writeTune("G", '"G"GBd "D7/F#"b^c\'d\'|'));
  assert.equal(s, 5);
});

test("transposition : une altération vaut jusqu'à la fin de la mesure", () => {
  const { abc } = transposeAbc(writeTune("G", "^cc|c=f|"), { semi: 2 });
  assert.equal(abc, writeTune("A", "^dd|d=g|"));
});

test("transposition : le mode est gardé, et l'écriture la moins altérée choisie", () => {
  assert.match(transposeAbc(writeTune("Edor", "E"), { semi: 1 }).abc, /^K:Fdor$/m);
  assert.match(transposeAbc(writeTune("G", "G"), { semi: 1 }).abc, /^K:Ab$/m);
});

test("transposition impossible : l'erreur dit pourquoi", () => {
  assert.throws(() => transposeAbc("X:1\nABC", { semi: 1 }), /Pas de tonalité/);
  assert.throws(() => transposeAbc(writeTune("HP", "A"), { semi: 1 }), /non standard/);
  assert.throws(() => transposeAbc(writeTune("G", "A"), { semi: 0 }), /différent de zéro/);
});

test("accords écrits : retirés des notes, pas des paroles ni du titre", () => {
  const abc = writeTune("G", '"G"GA "^slow"B"D7"c|\nw: "A" la');
  assert.ok(hasWrittenChords(abc));
  assert.equal(removeWrittenChords(abc), writeTune("G", 'GA "^slow"Bc|\nw: "A" la'));
  const { abc: cleaned, removed } = extractChords(abc);
  assert.deepEqual(
    removed.map(({ position, text }) => [cleaned[position], text]),
    [
      ["G", '"G"'],
      ["c", '"D7"'],
    ],
  );
});

test("noms d'accords : bémols ou dièses, basse et décalage gardés", () => {
  assert.equal(transposeChord("D/F#>", 1), "D#/G>");
  assert.equal(transposeChord("Bb", 5, FLATS), "Eb");
  assert.equal(transposeChord("G", 1, SHARPS), "G#");
  assert.equal(transposeChord("%", 3), "%");
  assert.equal(transposeChord("NC", 3), "NC");
});

test("noms d'accords : symboles, aller et retour", () => {
  for (const chord of ["Cmaj7", "F#m7b5", "Bdim7", "Gaug", "Am7"]) {
    assert.equal(readSymbols(writeSymbols(chord)), chord);
  }
  assert.equal(writeSymbols("Cmaj7"), "CΔ7");
});

test("accords d'une tonalité, en montant depuis la tonique", () => {
  assert.deepEqual(listKeyChords("G maj"), [..."G,Am,Bm,G/B,C,D,Em,F,D/F#".split(",")]);
  assert.deepEqual(listKeyChords("?"), ["C", "F", "G", "Am"]);
  assert.equal(listColorChords("D maj").length, 12);
  assert.equal(listColorChords("D maj")[0], "Dmaj7");
});

test("tonalités d'un morceau dont une partie change", () => {
  assert.equal(getKeyLabel({ key: "G maj", parts: 2, pk: ["", "D maj"] }), "G maj / D maj");
  assert.equal(getKeyLabel({ key: "G maj" }), "G maj");
  assert.equal(getKeyLabel({}), "?");
});

test("bloc de 8 mesures joué deux fois : écrit une fois", () => {
  const block = [..."GCDGGCDG"].map((chord) => [chord]);
  const { bars, repeats, sources } = foldRepeats([...block, ...block, ["G"]]);
  assert.equal(bars.length, 9);
  assert.deepEqual(repeats, [2, 1]);
  assert.equal(sources[8], 16);
});

test("mesures : la grille et la partition n'écrivent pas les reprises de la même façon", () => {
  const block = Array.from({ length: 8 }, () => ["G"]);
  const written = [0, 1, 2, 3, 4, 5, 6, 7];
  const twice = [...written, ...written];
  assert.equal(matchBars({ m: block, rep: [2] }, twice)(3), 3);
  assert.equal(matchBars({ m: block }, twice)(7), 7);
  assert.equal(matchBars({ m: [...block, ...block] }, written)(2), 2);
});

const FOUR_FOUR = { num: 4, den: 4, length: 1 };
const createBar = (...notes) =>
  notes.map((note, index) => ({ note, time: index / 4, length: 1 / 4, weight: 1 / 4 }));

test("grille automatique : l'accord suit la mélodie et finit sur la tonique", () => {
  const key = parseKey("D maj");
  const playedBars = [createBar(2, 6, 9, 2), createBar(7, 11, 2, 7), createBar(2, 6, 9, 2)];
  const chosen = chooseChords({
    playedBars,
    meter: FOUR_FOUR,
    candidates: listCandidates([key]),
    partCount: 1,
    isRich: false,
  });
  assert.deepEqual(
    chosen.map((slots) => slots.map(({ candidate }) => candidate.name)),
    [
      ["D", "D"],
      ["G", "G"],
      ["D", "D"],
    ],
  );
  assert.deepEqual(listScaleNotes(key), [2, 4, 6, 7, 9, 11, 1]);
});

test("grille automatique : part des mesures nouvelles", () => {
  const grid = { m: [["G"], ["C"], ["D"], ["G"]] };
  const other = { m: [["G"], ["Am"], ["D"], ["G"]] };
  assert.equal(measureNovelty(grid, [other]), 0.25);
  const heard = listHeardChords([other], { barCount: 4, slotCount: 2 });
  assert.deepEqual([...heard[3]], ["Am"]);
});

test("couleurs : refusées si une note importante de la mélodie frotte", () => {
  const chord = listChordNotes(0, "7");
  const options = { minimum: 0.3, beat: 1 / 4 };
  assert.ok(fitsMelody(chord, createBar(0, 4, 10, 0), options));
  assert.ok(!fitsMelody(chord, createBar(0, 11, 0, 0), options));
  assert.ok(!fitsMelody(null, [], options));
});
