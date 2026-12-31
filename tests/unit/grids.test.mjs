/** Grilles en mesures : décalages, reprises, parties, sélection, écriture au stylet, diagonales. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  EMPTY_REMOVED,
  pasteBars,
  removeBars,
  SAME_REMOVED,
  toggleRepeat,
  unfoldBlock,
} from "../../src/js/features/grids/model/bar-edits.js";
import { formatBar, readBar } from "../../src/js/features/grids/model/bar-text.js";
import { listPlayedBars } from "../../src/js/features/grids/model/blocks.js";
import { changeBass, changeType, splitName } from "../../src/js/features/grids/model/chord-name.js";
import { listChordNotes } from "../../src/js/shared/music/chord-notes.js";
import { countBeats, splitDiagonally } from "../../src/js/features/grids/model/diagonals.js";
import { listDifferentBars } from "../../src/js/features/grids/score/different-repeats.js";
import { layOutGrid } from "../../src/js/features/grids/model/grid-layout.js";
import { readHandwriting } from "../../src/js/features/grids/model/handwriting.js";
import { getPartKey, setPartKey } from "../../src/js/features/grids/model/part-keys.js";
import { listParts } from "../../src/js/features/grids/model/parts.js";
import {
  createSelection,
  keepInside,
  listSelected,
  selectBlock,
  touchBar,
} from "../../src/js/features/grids/model/selection.js";
import {
  applyStructure,
  countPlayedBars,
  fitsStructure,
  readStructure,
} from "../../src/js/features/grids/model/structure.js";
import {
  applyMeter,
  AUTOMATIC,
  BY_HAND,
  getOrigin,
  getSignature,
  KEPT,
  listPublicGrids,
  removeEmptyGrids,
  RETOUCHED,
  setGrids,
} from "../../src/js/features/grids/model/tune-grids.js";
import {
  findChordAt,
  listChordStarts,
  readChordTiming,
  writeChordTiming,
} from "../../src/js/shared/chord-timing.js";

const createBars = (count, chord) => Array.from({ length: count }, () => (chord ? [chord] : []));

test("décalage d'un accord : lu, écrit, et sa place dans la mesure", () => {
  assert.deepEqual(readChordTiming("G>>"), { name: "G", eighths: 2, beats: 0, color: "" });
  assert.deepEqual(readChordTiming("Am7^<"), { name: "Am7", eighths: -1, beats: -1, color: "" });
  assert.equal(writeChordTiming("D/F#", -1, 1), "D/F#<_");
  assert.deepEqual(listChordStarts(["G", "D"], 1), [0, 4]);
  assert.deepEqual(listChordStarts(["G", "D<"], 1), [0, 3]);
  assert.deepEqual(listChordStarts(["G<", "D"], 0.75), [-1, 3]);
  assert.equal(findChordAt(["G", "D<"], 3, 1), 1);
  assert.equal(findChordAt(["G", "D<"], 2, 1), 0);
});

test("texte d'une mesure : flèches, silence, quatre accords au plus", () => {
  assert.equal(formatBar(["G>", "D/F#", "NC", "Am^"]), "G▶ D/F# NC Am←");
  assert.deepEqual(readBar("G▶, D/F#  nc Am← C"), ["G>", "D/F#", "NC", "Am^"]);
  assert.deepEqual(readBar("   "), []);
});

test("nom d'un accord : type et basse changés, décalage gardé", () => {
  assert.equal(splitName("D7/F#").bass, "F#");
  assert.equal(changeType("G>", "m7"), "Gm7>");
  assert.equal(changeBass("D7_", "F#"), "D7/F#_");
  assert.ok(listChordNotes("C").length >= 3);
});

test("mesures jouées, reprises comprises", () => {
  const grid = { m: createBars(12, "G"), rep: [2, 1] };
  const played = listPlayedBars(grid);
  assert.equal(played.length, 20);
  assert.equal(played[8], 0);
  assert.equal(countPlayedBars(12, [2, 1]), 20);
});

test("jouer un bloc deux fois : le suivant est retiré s'il est vide ou pareil", () => {
  const empty = { m: [...createBars(8, "G"), ...createBars(8)] };
  assert.equal(toggleRepeat(empty, 0), EMPTY_REMOVED);
  assert.deepEqual([empty.m.length, empty.rep], [8, [2]]);

  const same = { m: createBars(16, "G") };
  assert.equal(toggleRepeat(same, 0), SAME_REMOVED);
  assert.equal(same.m.length, 8);

  const different = { m: [...createBars(8, "G"), ...createBars(8, "D")] };
  assert.equal(toggleRepeat(different, 0), "");
  assert.deepEqual([different.m.length, different.rep], [16, [2, 1]]);
  toggleRepeat(different, 0);
  assert.equal("rep" in different, false);
});

test("dérouler un bloc : mesures recopiées, reprises des autres blocs gardées", () => {
  const grid = { m: [...createBars(8, "G"), ...createBars(8, "D")], rep: [2, 2] };
  assert.equal(unfoldBlock(grid, 0), true);
  assert.deepEqual([grid.m.length, grid.rep], [24, [1, 1, 2]]);
  grid.m[0].push("C");
  assert.deepEqual(grid.m[8], ["G"]);
  assert.equal(unfoldBlock({ m: createBars(4, "G"), rep: [2] }, 0), false);
});

test("coller allonge la grille, enlever garde la reprise des blocs restants", () => {
  const grid = { m: createBars(2, "G") };
  pasteBars(grid, [["D"], ["A"]], 1);
  assert.deepEqual(grid.m, [["G"], ["D"], ["A"]]);

  const long = { m: createBars(16, "G"), rep: [1, 2] };
  removeBars(long, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([long.m.length, long.rep], [8, [2]]);
  removeBars(long, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(long.m, [[]]);
});

test("choisir des mesures : une, une suite, un bloc", () => {
  const selection = createSelection();
  touchBar(selection, 5);
  assert.deepEqual(listSelected(selection), [5]);
  touchBar(selection, 3, { extends: true });
  assert.deepEqual(listSelected(selection), [3, 4, 5]);
  touchBar(selection, 6);
  assert.deepEqual(listSelected(selection), [3, 4, 5, 6]);
  touchBar(selection, 12);
  selectBlock(selection, 14);
  assert.deepEqual(listSelected(selection), [8, 9, 10, 11, 12, 13]);
  keepInside(selection, 4);
  assert.deepEqual(listSelected(selection), [3]);
});

test("parties : A et A′ quand elles se ressemblent, noms choisis, sections d'une chanson", () => {
  const grid = { m: [...createBars(8, "G"), ...createBars(8, "D")], rep: [2, 2] };
  const labels = [...new Set(listParts(grid).map(({ label }) => label))];
  assert.deepEqual(labels, ["A", "B"]);
  assert.equal(listParts({ ...grid, pp: "off" }), null);

  const song = {
    m: createBars(6, "G"),
    sn: {
      n: 6,
      i: [
        [0, "Couplet"],
        [4, "Refrain"],
      ],
    },
  };
  const blocks = layOutGrid(song);
  assert.deepEqual(
    blocks.map(({ title }) => title),
    ["Couplet", "Refrain"],
  );
  assert.deepEqual(blocks[1].rows, [{ start: 4, end: 6, hasGap: false }]);
});

test("structure lue dans la partition, puis appliquée à la grille", () => {
  const bars = "GABc dedB|".repeat(8).slice(0, -1);
  const structure = readStructure(`X:1\nM:4/4\nK:G\n|:${bars}:|\n|:${bars}:|`);
  assert.equal(structure.barCount, 16);
  assert.deepEqual(structure.repeats, [2, 2]);
  const grid = { m: createBars(32, "G") };
  assert.equal(fitsStructure(grid, structure), true);
  applyStructure(grid, structure);
  assert.deepEqual([grid.m.length, grid.rep], [16, [2, 2]]);
  assert.equal(fitsStructure({ m: createBars(12, "G") }, structure), false);
});

test("origine d'une grille ; une proposition non gardée reste privée", () => {
  const automatic = { m: [["G"]], src: "auto" };
  automatic.asig = getSignature(automatic);
  assert.equal(getOrigin({ m: [["G"]] }), BY_HAND);
  assert.equal(getOrigin(automatic), AUTOMATIC);
  assert.equal(getOrigin({ ...automatic, ok: 1 }), KEPT);
  assert.equal(getOrigin({ ...automatic, m: [["D"]] }), RETOUCHED);
  const secret = { m: [["A"]], priv: 1 };
  const tune = { grid: automatic, galt: [secret, { m: [["C"]] }] };
  assert.deepEqual(listPublicGrids(tune), [{ m: [["C"]] }]);
});

test("versions d'un morceau : la première est la préférée, les vides s'en vont", () => {
  const tune = { abc: "X:1\nM: 6/8\nK:G" };
  setGrids(tune, [{ m: [[]] }, { m: [["G"]] }]);
  applyMeter(tune);
  assert.equal(removeEmptyGrids(tune), true);
  assert.deepEqual(tune.grid, { m: [["G"]], ts: "6/8" });
  assert.equal("galt" in tune, false);
  assert.equal(removeEmptyGrids(tune), false);
});

test("tonalité de chaque partie", () => {
  const tune = { key: "D maj" };
  setPartKey(tune, 2, { tonic: "G", mode: "" });
  assert.deepEqual(tune.pk, ["", "", "G maj"]);
  assert.deepEqual(getPartKey(tune, 2), { tonic: "G", mode: "maj" });
  assert.deepEqual(getPartKey(tune, 1), { tonic: "", mode: "" });
  setPartKey(tune, 2, { tonic: "", mode: "" });
  assert.equal("pk" in tune, false);
  setPartKey(tune, 0, { tonic: "", mode: "" });
  assert.equal(tune.key, "?");
});

test("écriture au stylet : accords reconnus, lettres confondues, texte illisible", () => {
  assert.deepEqual(readHandwriting("Em D/F#", []), { chords: ["Em", "D/F#"], isUnclear: false });
  assert.deepEqual(readHandwriting("6", ["G"]).chords, ["G"]);
  assert.equal(readHandwriting("zzz", []).isUnclear, true);
});

test("mesure en diagonales : découpage selon la part de chaque accord", () => {
  assert.equal(countBeats("6/8"), 2);
  assert.equal(countBeats("3/4"), 3);
  assert.equal(splitDiagonally([], "4/4"), null);
  assert.equal(splitDiagonally(["G"], "4/4").shape, "1");
  assert.equal(splitDiagonally(["G", "%", "%", "D"], "4/4").shape, "3/4,1/4");
  assert.equal(splitDiagonally(["G", "D"], "3/4").shape, "2/3,1/3");
  assert.deepEqual(splitDiagonally(["G", "D", "Em", "C"], "4/4").chords, ["G", "D", "Em", "C"]);
});

test("mesure en diagonales : un accord tenu au milieu, dans les deux sens", () => {
  const bar = ["G", "D", "%", "Em"];
  const clockwise = splitDiagonally(bar, "4/4");
  const counterclockwise = splitDiagonally(bar, "4/4", true);
  assert.equal(clockwise.shape, "1/4,1/2,1/4");
  assert.deepEqual(clockwise.chords, ["G", "D", "Em"]);
  assert.deepEqual(clockwise.lines[1], [-1, -1, 0, 0]);
  // Le premier accord en haut, le deuxième dans la moitié en bas à gauche, le dernier à droite.
  assert.deepEqual(counterclockwise.lines[1], [0, 0, 1, 1]);
  const [first, held, final] = counterclockwise.areas;
  assert.ok(first[1] > 0 && held[2] < 0 && held[3] < 0 && final[0] > 0);
});

test("mesure en diagonales : le dernier temps n'est jamais collé au premier", () => {
  /** Quart de la case où tombe chaque temps, dans l'ordre de lecture. */
  const clockwise = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  const counterclockwise = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ];
  const bars = [
    ["G", "D"],
    ["G", "%", "%", "D"],
    ["G", "D", "%", "%"],
    ["G", "%", "D", "C"],
    ["G", "D", "C", "%"],
    ["G", "D", "%", "C"],
    ["G", "D", "C", "A"],
  ];
  for (const [quarters, isCounterclockwise] of [
    [clockwise, false],
    [counterclockwise, true],
  ]) {
    for (const bar of bars) {
      const beats = bar.length === 2 ? [bar[0], "%", bar[1], "%"] : bar;
      const { lines } = splitDiagonally(bar, "4/4", isCounterclockwise);
      const drawn = lines.flatMap(([x1, y1, x2, y2]) =>
        [
          [x1, y1],
          [x2, y2],
        ]
          .filter(([x]) => x)
          .map(String),
      );
      const expected = beats.flatMap((beat, index) => {
        const [x, y] = quarters[index];
        const [previousX, previousY] = quarters.at(index - 1);
        return beat === "%" ? [] : [String([x + previousX, y + previousY])];
      });
      assert.deepEqual([...new Set(drawn)].sort(), expected.sort(), bar.join(" "));
    }
  }
});

test("« ×2 » : au milieu des lignes de son bloc", () => {
  const grid = { m: Array(16).fill(["G"]), rep: [2, 2], k: 4 };
  const rows = layOutGrid(grid).flatMap((block) => block.rows);
  assert.deepEqual(
    rows.map(({ repeat, repeatRows }) => [repeat, repeatRows]),
    [
      [null, 2],
      [2, 2],
      [null, 2],
      [2, 2],
    ],
  );
});

test("reprises de la partition où la grille change d'accords", () => {
  const once = Array.from({ length: 8 }, (_, bar) => bar);
  const playedBars = [...once, ...once];
  const first = Array(8).fill(["G"]);
  const grid = { m: [...first, ...first] };
  assert.deepEqual(listDifferentBars(grid, playedBars), []);
  // Une mesure vide prolonge l'accord : rien ne change à l'oreille.
  grid.m[9] = [];
  assert.deepEqual(listDifferentBars(grid, playedBars), []);
  grid.m[10] = ["Em"];
  assert.deepEqual(listDifferentBars(grid, playedBars), [2]);
  assert.deepEqual(listDifferentBars(grid, playedBars, new Set([4])), []);
  assert.deepEqual(listDifferentBars({ m: first, rep: [2] }, playedBars), []);
});
