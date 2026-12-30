/** Grille libre (src/js/features/free-sheet/) : éléments, accords d'une mesure, croches, historique. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  canMoveLabel,
  getLabelPosition,
  hasLabelPerRow,
  isLabelCentered,
  moveLabel,
  setLabelPerRow,
} from "../../src/js/features/free-sheet/left-labels.js";
import {
  canExtendMark,
  listMarks,
  setMark,
  setMarkExtended,
} from "../../src/js/features/free-sheet/right-marks.js";
import {
  addSeventh,
  eraseChord,
  fillBar,
  getBeatIndex,
  listParts,
  readChord,
  setChord,
  splitBar,
  SPLITS,
  toggleBass,
  toggleQuality,
  typeIntoBar,
  writeChordName,
} from "../../src/js/shared/music/bar-places.js";
import {
  BARS,
  changeBarCount,
  countRows,
  createElement,
  DIAGRAMS,
  getLabel,
  getOffset,
  INK,
  listBars,
  listLabels,
  listWrittenChords,
  moveElement,
  removeEmptyBlocks,
  setLabel,
  setOffset,
  TEXT,
  TITLE,
} from "../../src/js/features/free-sheet/elements.js";
import { createHistory } from "../../src/js/features/free-sheet/history.js";
import { readMeter } from "../../src/js/features/free-sheet/meters.js";

const findSplit = (shape) => SPLITS.find((split) => split.shape === shape).beats;

test("une suite de mesures se range par lignes de quatre, décalage compris", () => {
  const element = createElement(BARS, 3);
  assert.deepEqual(element.m, [[], [], []]);
  assert.equal(countRows(element), 1);
  setOffset(element, 5);
  assert.equal(getOffset(element), 1);
  changeBarCount(element, 1);
  assert.equal("of" in element, false);
  changeBarCount(element, 1);
  assert.equal(countRows(element), 2);
  assert.equal(countRows({ k: TEXT, tx: "a\nb\nc" }), 3);
  assert.equal(countRows({ k: TITLE, tx: "a" }), 1);
});

test("une suite garde au moins une mesure", () => {
  const element = createElement(BARS, 1);
  changeBarCount(element, -1);
  assert.equal(element.m.length, 1);
});

test("chaque ligne a son repère ; un repère vidé ne laisse pas de trace", () => {
  const element = createElement(BARS, 8);
  setLabel(element, 0, " A ");
  setLabel(element, 1, "B");
  assert.equal(getLabel(element, 1), "B");
  assert.deepEqual(listLabels([element, createElement(TITLE)]), ["A", "B"]);
  setLabel(element, 0, "");
  setLabel(element, 1, "");
  assert.deepEqual(Object.keys(element).sort(), ["id", "k", "m"]);
});

test("les mesures et les accords sont lus dans l'ordre de la feuille", () => {
  const first = { id: "a", k: BARS, m: [["D", "%", "G"], []] };
  const last = { id: "b", k: BARS, m: [["NC"]] };
  const elements = [first, createElement(TITLE), last];
  assert.deepEqual(listBars(elements), [
    { elementId: "a", barIndex: 0 },
    { elementId: "a", barIndex: 1 },
    { elementId: "b", barIndex: 0 },
  ]);
  assert.deepEqual(listWrittenChords(elements), ["D", "G", "NC"]);
});

test("déplacer un élément, retirer les blocs vides", () => {
  const bars = { id: "a", k: BARS, m: [[]] };
  const elements = [
    bars,
    { id: "b", k: TITLE },
    { id: "c", k: INK },
    { id: "d", k: DIAGRAMS, d: [] },
  ];
  moveElement(elements, "a", 1, 2);
  assert.deepEqual(
    elements.map(({ id }) => id),
    ["b", "a", "c", "d"],
  );
  assert.equal(bars.of, 2);
  assert.deepEqual(
    removeEmptyBlocks(elements).map(({ id }) => id),
    ["b", "a"],
  );
});

test("les prolongations font partie de l'accord d'avant", () => {
  assert.deepEqual(listParts(["D", "%", "G"]), [
    { chord: "D", length: 2, index: 0 },
    { chord: "G", length: 1, index: 2 },
  ]);
  assert.deepEqual(listParts([]), [{ chord: "", length: 1, index: 0 }]);
  assert.equal(getBeatIndex(["D", "%", "G"], 1), 2);
  assert.equal(getBeatIndex(["D"], 3), 0);
});

test("découper une mesure garde ses accords", () => {
  assert.deepEqual(splitBar(["D"], findSplit("3/4,1/4")), {
    bar: ["D", "%", "%", ""],
    part: 1,
    lastPart: 0,
  });
  assert.deepEqual(splitBar(["D", "G"], findSplit("1")), { bar: ["D"], part: 0, lastPart: 0 });
  assert.deepEqual(splitBar([], findSplit("1/2,1/2")), {
    bar: ["", ""],
    part: 0,
    lastPart: null,
  });
});

test("effacer retire l'accord choisi, sinon le dernier écrit, puis vide la mesure", () => {
  assert.deepEqual(eraseChord(["D", "G"], 1, null), { bar: ["D", ""], part: 1 });
  assert.deepEqual(eraseChord(["D", ""], 1, 0), { bar: ["", ""], part: 0 });
  assert.deepEqual(eraseChord(["", ""], 0, null), { bar: [], part: 0 });
  assert.deepEqual(eraseChord(["D"], 0, null), { bar: [], part: 0 });
});

test("remplir une mesure garde son découpage quand le nombre d'accords est le même", () => {
  assert.deepEqual(fillBar(["D", "%", "%", "G"], "3/4,1/4", ["A", "E"]), ["A", "%", "%", "E"]);
  assert.deepEqual(fillBar(["D", "%", "%", "G"], "3/4,1/4", ["A"]), ["A"]);
  assert.deepEqual(fillBar([], "1", ["A", "D", "G"]), ["A", "%", "D", "G"]);
  assert.deepEqual(setChord([], 0, "D"), ["D"]);
});

test("changer le type ou la basse d'un accord ; le même deux fois l'enlève", () => {
  const chord = readChord("Dm/F>");
  assert.deepEqual(chord, { root: "D", quality: "m", bass: "F", timing: ">" });
  assert.equal(writeChordName(toggleQuality(chord, "m")), "D/F");
  assert.equal(writeChordName(toggleBass(chord, "F")), "Dm");
  assert.equal(writeChordName(toggleBass(chord, "D")), "Dm");
  assert.equal(writeChordName(addSeventh(chord)), "Dm7/F");
  assert.equal(writeChordName(addSeventh(readChord("Dmaj7"))), "D7");
  assert.equal(readChord("NC"), null);
});

test("croches et temps d'une mesure", () => {
  assert.deepEqual(readMeter("6/8"), { eighths: 6, beat: 3, length: 0.75 });
  assert.deepEqual(readMeter("3/4"), { eighths: 6, beat: 2, length: 0.75 });
});

test("annuler et rétablir ; écrire après une annulation oublie la suite", () => {
  const history = createHistory({ e: [] });
  history.record({ e: [1] });
  history.record({ e: [1] });
  history.record({ e: [1, 2] });
  assert.deepEqual(history.move(-1), { e: [1] });
  assert.equal(history.canRedo(), true);
  history.record({ e: [3] });
  assert.equal(history.canRedo(), false);
  assert.equal(history.move(1), null);
  assert.deepEqual(history.move(-1), { e: [1] });
  assert.deepEqual(history.move(-1), { e: [] });
  assert.equal(history.canUndo(), false);
});

test("accords tapés : le découpage choisi est gardé tant que la mesure est vide", () => {
  assert.deepEqual(typeIntoBar(["", "", "%", ""], ["Am", "D", "G"]), ["Am", "D", "%", "G"]);
  assert.deepEqual(typeIntoBar(["", "", "%", ""], ["Am", "D"]), ["Am", "D"]);
  assert.deepEqual(typeIntoBar(["A", "%", "%", "D"], ["A", "D"]), ["A", "D"]);
  assert.deepEqual(typeIntoBar([], ["A"]), ["A"]);
});

test("à droite : « ×2 » pour une ligne, puis deux avec l'accolade, ou un texte", () => {
  const element = createElement(BARS, 12);
  setMark(element, 1, "×2");
  assert.deepEqual(listMarks(element), [{ row: 1, text: "×2", span: 1 }]);
  setMark(element, 2, "fin");
  setMarkExtended(element, 1, true);
  assert.deepEqual(listMarks(element), [{ row: 1, text: "×2", span: 2 }]);
  assert.equal(canExtendMark(element, 1), false);
  setMark(element, 2, " ralentir ");
  assert.deepEqual(element.rm, { 1: { t: "ralentir", n: 2 } });
  setMarkExtended(element, 2, false);
  setMark(element, 1, "");
  assert.deepEqual(Object.keys(element).sort(), ["id", "k", "m"]);
});

test("à droite : une ancienne répétition vaut pour toute la suite, sans déborder", () => {
  const element = { ...createElement(BARS, 8), rp: 3 };
  assert.deepEqual(listMarks(element), [{ row: 0, text: "×3", span: 2 }]);
  setMark(element, 1, "×2");
  assert.deepEqual([element.rp, element.rm], [undefined, { 0: { t: "×2", n: 2 } }]);
  changeBarCount(element, -1);
  for (let count = 0; count < 4; count++) changeBarCount(element, -1);
  assert.deepEqual(listMarks(element), [{ row: 0, text: "×2", span: 1 }]);
});

test("un bloc de mesures prend le découpage choisi", () => {
  assert.deepEqual(createElement(BARS, 2, [0, 1]).m, [
    ["", ""],
    ["", ""],
  ]);
  assert.deepEqual(createElement(BARS, 2).m, [[], []]);
});

test("le repère est centré sur la suite, et le reste quand elle grandit", () => {
  const element = { ...createElement(BARS, 8), lb: "A" };
  assert.deepEqual([getLabelPosition(element), isLabelCentered(element)], [1, true]);
  changeBarCount(element, 1);
  assert.deepEqual([getLabelPosition(element), isLabelCentered(element)], [2, true]);
});

test("le repère monte et descend par demi-lignes, sans sortir de la suite", () => {
  const element = { ...createElement(BARS, 12), lb: "A" };
  moveLabel(element, -1);
  assert.equal(element.lp, 1);
  moveLabel(element, -1);
  assert.deepEqual([element.lp, canMoveLabel(element, -1)], [0, false]);
  moveLabel(element, 1);
  moveLabel(element, 1);
  assert.equal("lp" in element, false);
  moveLabel(element, 1);
  moveLabel(element, 1);
  assert.deepEqual([element.lp, canMoveLabel(element, 1)], [4, false]);
  for (let count = 0; count < 8; count++) changeBarCount(element, -1);
  assert.equal(getLabelPosition(element), 0);
});

test("un repère par ligne : les anciens restent, et se retrouvent après un repère unique", () => {
  const element = { ...createElement(BARS, 8), l2: { 1: "B" } };
  assert.equal(hasLabelPerRow(element), true);
  setLabelPerRow(element, false);
  assert.deepEqual([hasLabelPerRow(element), element.lb, element.lp], [false, "B", "c"]);
  assert.equal(isLabelCentered(element), true);
  setLabelPerRow(element, true);
  assert.equal(getLabel(element, 1), "B");
});

test("à droite : « x2 » tapé au clavier est un « ×2 », et s'enlève comme lui", () => {
  const element = {
    id: "x",
    k: "s",
    m: Array(8).fill(["Em"]),
    rm: { 0: { t: "x2" }, 1: { t: "2x Tom" } },
  };
  assert.deepEqual(
    listMarks(element).map(({ text }) => text),
    ["×2", "2x Tom"],
  );
  setMark(element, 0, "");
  setMark(element, 1, "X 3");
  assert.deepEqual(element.rm, { 1: { t: "×3" } });
});
