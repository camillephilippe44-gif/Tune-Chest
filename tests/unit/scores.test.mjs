/** Éditeur de partition : calculs sur le texte ABC, sans écran (js/features/scores/). */
import assert from "node:assert/strict";
import { test } from "node:test";

const load = (path) => import(`../../src/js/features/scores/${path}.js`);
const { readLength, writeLength, scaleLength, nameLength } =
  await import("../../src/js/shared/abc/lengths.js");
const { fromMidi, readPitch, toMidi, writePitch } =
  await import("../../src/js/shared/abc/pitches.js");
const { readNote, writeNote } = await load("editor/abc/notes");
const { listKeys, readKey } = await load("editor/abc/keys");
const { breakLines, joinLines, toOriginalPosition } = await load("editor/abc/lines");
const { findWrongBars, describeWrongBar } = await load("editor/bar-check");
const { createHistory } = await load("editor/history");
const { setBarsPerLine } = await import("../../src/js/shared/abc/bars-per-line.js");
const { regroup } = await load("editor/operations/grouping");
const { groupBeams, joinChosen, splitChosen, toggleBeam } = await load("editor/operations/beams");
const { moveNote, replacePitch, setAccidental } = await load("editor/operations/pitch");
const { shiftNotes } = await load("editor/operations/shift");
const { setLength, toggleDot, toggleRest, toggleSplit } = await load("editor/operations/lengths");
const { toggleMark, toggleRoll, toggleTie } = await load("editor/operations/marks");
const { toggleGrace } = await load("editor/operations/grace");
const { toggleTriplet } = await load("editor/operations/triplets");
const { toggleSlur } = await load("editor/operations/slur");
const { addAfterSelection, deleteSelection, insertNote } = await load("editor/operations/add");
const bars = await load("editor/operations/bars");
const { addBrace, countChosenBars, findBraceProblem, removeBrace, renameBrace, selectWholeBars } =
  await load("editor/operations/braces");
const { describeUnrolling, unrollRepeats } = await load("editor/operations/unroll-repeats");
const { keepFirstVoice, readBraces, readParts, startPartsOnNewLine } =
  await import("../../src/js/shared/abc/parts.js");
const { countEmptyBars, deleteBar, removeEmptyBars } = await load("editor/operations/delete-bar");
const { copySelection, pasteNotes } = await load("editor/operations/clipboard");
const { followRange } = await load("editor/abc/copied-range");
const { moveSelectionTo } = await load("editor/operations/move");
const navigation = await load("editor/operations/navigation");

const HEAD = "X:1\nM:4/4\nL:1/8\nK:G\n";
const NOTE =
  /(?:\([23]|"[^"]*"|\{[^}]*\}|[.~(])*(?:\[[A-Ga-g^_=]+\]|[\^_=]?[A-Ga-gz][,']*)[\d/]*[-)]*/g;

/** Partition lue sans abcjs : assez pour ces exemples. `index` : note choisie. */
function createScore(music, index = null, { head = HEAD, meter = { num: 4, den: 4 } } = {}) {
  const abc = head + music;
  let tripletCount = 0;
  const notes = [...abc.matchAll(NOTE)]
    .filter(({ index }) => index >= head.length && abc.slice(index - 2, index) !== "P:")
    .map((match) => {
      const start = match.index;
      const end = start + match[0].length;
      if (match[0].includes("(3")) tripletCount = 3;
      const [numerator, denominator] = readLength(readNote(match[0]).length);
      const ratio = tripletCount-- > 0 ? 2 / 3 : 1;
      const length = (numerator / denominator / 8) * ratio;
      const isRest = /z/.test(match[0]);
      return { start, end, textStart: start, textEnd: end, length, isRest };
    });
  const note = notes[index];
  const selection = note ? { start: note.start, end: note.end } : null;
  return { abc, notes, selection, meter, signature: { F: 1 } };
}
/** Musique après une opération, sans l'en-tête. */
const getMusic = (result) => result.abc.slice(HEAD.length);
const select = (score, first, last) => ({
  ...score,
  selection: { start: score.notes[first].start, end: score.notes[last].end, isRange: true },
});

test("durées ABC", () => {
  assert.deepEqual(readLength("3/2"), [3, 2]);
  assert.deepEqual(readLength("//"), [1, 4]);
  assert.equal(writeLength([2, 4]), "/");
  assert.equal(writeLength([6, 4]), "3/2");
  assert.equal(scaleLength("2", 3, 2), "3");
  assert.equal(nameLength([3, 8]), "noire pointée");
  assert.equal(nameLength([5, 16]), "5/16 de ronde");
});

test("hauteurs : aller et retour entre le texte, les degrés et le piano", () => {
  for (const [letter, octave] of [
    ["C", ","],
    ["B", ""],
    ["c", ""],
    ["g", "'"],
  ]) {
    assert.equal(writePitch(readPitch(letter, octave)), letter + octave);
  }
  const signature = { F: 1, C: 1 };
  for (let midi = 48; midi < 90; midi++) {
    const { accidental, pitch } = fromMidi(midi, signature);
    assert.equal(toMidi(pitch, accidental, signature), midi);
  }
  assert.deepEqual(fromMidi(66, signature), { accidental: "", pitch: 3 });
  assert.deepEqual(fromMidi(65, signature), { accidental: "=", pitch: 3 });
});

test("une note relue est réécrite à l'identique", () => {
  for (const text of ['"Em"~^c\'3/2-', "(3A", "{c}B2", "[Gd]4 ", "z2", '!trill!"^∿"_e,']) {
    assert.equal(writeNote(readNote(text)), text);
  }
  assert.equal(readNote("|"), null);
});

test("tonalités : modes et changements en cours de morceau", () => {
  const { noteName, modeName, tonic, scale } = readKey("Edor");
  assert.deepEqual([noteName, modeName, tonic], ["Mi", "dorien", 4]);
  assert.deepEqual(
    [...scale].sort((a, b) => a - b),
    [1, 2, 4, 6, 7, 9, 11],
  );
  const keys = listKeys("X:1\nK:G\nabc|[K:Bm]abc|[K:Bm]d\nK:D\n");
  assert.deepEqual(
    keys.map(({ text }) => text),
    ["G", "Bm", "D"],
  );
});

test("4 mesures par ligne à l'écran, sans perdre les positions du texte", () => {
  const abc = `${HEAD}AB|cd|ef|ga|bc'|"|x"ab|\ncd|ef|`;
  const { abc: shown, insertions } = breakLines(abc);
  assert.equal(shown, `${HEAD}AB|cd|ef|ga|\nbc'|"|x"ab| cd|ef|`);
  const position = shown.indexOf("bc'");
  assert.equal(toOriginalPosition(position, insertions), abc.indexOf("bc'"));
  assert.equal(joinLines("T:x\nK:G\nab|\ncd|"), "%:x\nK:G\nab| cd|");
});

test("n mesures par ligne : la levée et la 2e fin ne comptent pas", () => {
  const abc = `${HEAD}A|B4c4|d4e4|f4g4|1a8:|2b8|]c4d4|e8|]`;
  const lines = setBarsPerLine(abc, 2).split("\n").slice(4);
  assert.deepEqual(lines, ["A| B4c4| d4e4|", "f4g4|1 a8:|2 b8|]", "c4d4| e8|]", ""]);
  assert.equal(setBarsPerLine(`${HEAD}ab|cd|\nw:la la`, 2), null);
});

test("les « ! » de fin de ligne ne font disparaître aucune mesure", () => {
  const lines = [
    "K:Edor",
    "e3d B2dB|A3B A2GF|",
    "!e3d !trill!B2dB|gefd Beed:||",
    "!e3d Bdeg|BdAd BEEE|",
  ];
  const arranged = setBarsPerLine(lines.join("\n"), 2);
  assert.equal(arranged.match(/\|+/g).length, 6);
  assert.deepEqual(arranged.match(/![^!]*!?/g), ["!trill!"]);
});

test("contrôle des mesures : levée acceptée, mesure trop courte signalée", () => {
  const { abc, notes, meter } = createScore("A|ABcd efga|ABc|b8|");
  const barNotes = [notes.slice(0, 1), notes.slice(1, 9), notes.slice(9, 12), notes.slice(12)];
  const wrongBars = findWrongBars({ abc, bars: barNotes, meter });
  assert.deepEqual(
    wrongBars.map(({ number }) => number),
    [2],
  );
  assert.equal(
    describeWrongBar(wrongBars[0], { abc, meter }),
    "Mesure 2 : 3 croches au lieu de 8 ▸",
  );
  assert.equal(findWrongBars({ abc, bars: barNotes, meter: null }), null);
});

test("annuler et rétablir", () => {
  const history = createHistory();
  history.remember("a");
  assert.equal(history.undo("b"), "a");
  assert.equal(history.redo("a"), "b");
  assert.equal(history.redo("b"), null);
});

test("hauteur : degré, octave, altération, remplacement", () => {
  assert.equal(getMusic(moveNote(createScore("^AB", 0), 1)), "BB");
  assert.equal(getMusic(moveNote(createScore("[GB]2", 0), 7)), "[gb]2");
  assert.equal(moveNote(createScore("z2", 0), 1).isWarning, true);
  assert.equal(getMusic(setAccidental(createScore("AB", 1), "^")), "A^B");
  const pitch = { accidental: "", pitch: 0 };
  const result = replacePitch(select(createScore("ABc"), 0, 2), pitch);
  assert.equal(getMusic(result), "CBc");
  assert.deepEqual(result.selectNotes, [1, 2]);
});

test("durée : choix, point, silence", () => {
  assert.equal(getMusic(setLength(createScore("AB", 0), [1, 4])), "A2B");
  assert.equal(getMusic(toggleDot(createScore("A2", 0))), "A3");
  assert.equal(getMusic(toggleDot(createScore("A3", 0))), "A2");
  assert.equal(getMusic(toggleRest(createScore("A2", 0))), "z2");
});

test("noire pointée ⇄ 3 croches, noire ⇄ 2 croches", () => {
  assert.equal(getMusic(toggleSplit(createScore("~A3 B", 0), 3)), "AAA B");
  assert.equal(getMusic(toggleSplit(createScore("A2 z2", 0), 2)), "AA z2");
  assert.equal(getMusic(toggleSplit(createScore("ABc d", 0), 3)), "A3 d");
  assert.equal(toggleSplit(createScore("AB|c", 0), 3).isWarning, true);
});

test("triolets : créer puis retirer", () => {
  const created = toggleTriplet(createScore("AB c", 0));
  assert.equal(getMusic(created), "(3ABA c");
  assert.equal(getMusic(toggleTriplet(createScore("(3ABA c", 0))), "AB c");
  assert.equal(getMusic(toggleTriplet(createScore("A2 c", 0))), "(3AAA c");
  assert.equal(toggleTriplet(createScore("(3ABc", 1)).isWarning, true);
  const jig = { meter: { num: 6, den: 8 } };
  assert.equal(getMusic(toggleTriplet(createScore("^AB", 0, jig))), "^A/A/B");
});

test("ornements et liaisons", () => {
  const rolled = '~A"<("B">)"c';
  assert.equal(getMusic(toggleRoll(createScore("ABc", 0))), rolled);
  assert.equal(getMusic(toggleRoll(createScore(rolled, 0))), "ABc");
  assert.equal(getMusic(toggleMark(createScore("A", 0), "shortRoll")), '"^∿"A');
  assert.equal(getMusic(toggleMark(createScore('"^∿"A', 0), "downRoll")), '"^⎍"A');
  assert.equal(getMusic(toggleMark(createScore('"v.2".A', 0), "staccato")), '"v.2"A');
  assert.equal(getMusic(toggleTie(createScore("AA", 0))), "A-A");
  assert.equal(getMusic(toggleSlur(createScore("AB c", 0))), "(AB) c");
  assert.equal(getMusic(toggleSlur(createScore("(AB) c", 0))), "AB c");
});

test("cut et tap : rattachés à la note choisie", () => {
  assert.equal(getMusic(toggleGrace(createScore("AB", 0), "cut")), "(A {d})B");
  assert.equal(getMusic(toggleGrace(createScore("A", 0), "tap")), "{G}A");
  assert.equal(getMusic(toggleGrace(createScore("{G}A", 0), "tap")), "A");
});

test("ligatures : groupes de 4 croches en 4/4, de 3 en 6/8", () => {
  assert.equal(getMusic(regroup(createScore("A B c d e f g a", 0))), "ABcd efga");
  const jig = { meter: { num: 6, den: 8 } };
  assert.equal(getMusic(regroup(createScore("ABcdef", 0, jig))), "ABc def");
  assert.equal(regroup(createScore("ABcd efga", 0)), null);
  assert.equal(getMusic(toggleBeam(createScore("AB", 0))), "A B");
  assert.equal(toggleBeam(createScore("A|B", 0)).isWarning, true);
});

test("ajouter et supprimer", () => {
  assert.equal(getMusic(addAfterSelection(createScore("A2B", 0))), "A2 A2B");
  assert.equal(getMusic(addAfterSelection(createScore("A2B", 0), { isRestAdded: true })), "A2 z2B");
  assert.equal(getMusic(deleteSelection(createScore("ABc", 1))), "Ac");
  const bar = select(createScore("AB|cd|"), 0, 1);
  bar.selection.isBar = true;
  assert.equal(getMusic(deleteSelection(bar)), "cd|");
});

test("note jouée au clavier : reliée, puis barre ajoutée quand la mesure est pleine", () => {
  const note = { accidental: "", pitch: 5, fraction: [1, 8], name: "La4" };
  const added = insertNote(createScore("GAB", 2), note);
  assert.equal(getMusic(added), "GABA");
  const [, completeBar] = insertNote(createScore("G6A", 1), note).followUps;
  assert.equal(getMusic(completeBar(createScore("G6AA", 2))), "G6AA | ");
  assert.equal(getMusic(insertNote(createScore("G8 | B", 0), note)), "G8 | A B");
  assert.equal(insertNote(createScore("", null), note).abc, `${HEAD}A`);
});

test("barres, fins, tonalité", () => {
  assert.equal(getMusic(bars.putBarLine(createScore("AB|c", 1), ":|")), "AB:|c");
  assert.equal(getMusic(bars.putBarLine(createScore("AB", 0), "|")), "A | B");
  assert.equal(getMusic(bars.toggleEnding(createScore("A|B", 1), 1)), "A|1B");
  assert.equal(getMusic(bars.toggleEnding(createScore("A|1B", 1), 1)), "A|B");
  const { abc } = bars.setField(createScore("AB", 0), "K", "Edor");
  assert.match(abc, /^K:Edor$/m);
  assert.match(bars.setField({ abc: "X:1\nK:G\nA" }, "M", "6/8").abc, /M:6\/8\nK:G/);
});

test("contrôle des mesures : la levée d'une partie complète la fin d'avant", () => {
  const split = (music) => {
    const score = createScore(music);
    const starts = score.notes.map(({ end }, index) => {
      const next = score.notes[index + 1];
      return next && /\|/.test(score.abc.slice(end, next.start)) ? index + 1 : -1;
    });
    const edges = [0, ...starts.filter((index) => index > 0), score.notes.length];
    const barNotes = edges.slice(1).map((edge, index) => score.notes.slice(edges[index], edge));
    return findWrongBars({ ...score, bars: barNotes }).map(({ number }) => number);
  };
  assert.deepEqual(split("d2|A8|B6||e2|c8|d8|]"), []);
  assert.deepEqual(split("A8|B6|e2|c8|d8|]"), [2, 3]);
  assert.deepEqual(split("A8|B6||c8|d8|]"), [2]);
});

test("dessin et texte ABC : chaque note dessinée revient à sa place dans le texte", () => {
  const examples = [
    "|:AB|cd|ef|ga|bc|de|fg|1ab:|2cd||\nP:C\n|:ga|bc::de|fg:|",
    "P:A\nAB|cd|ef|ga|\nbc|de|\nP:B\nfg|ab|]",
    "AB|cd|\nw: la la\nef|ga|",
    "V:1\nAB|cd|ef|ga|bc|de|\nV:2\nAB|cd|ef|ga|bc|de|",
    '"G"A2 B2|"^x|y"c2 d2|{e}f4|[ceg]4|A4|B4|',
  ];
  for (const music of examples) {
    const abc = HEAD + music;
    const { abc: shown, insertions } = breakLines(abc);
    for (let position = HEAD.length; position < shown.length; position++) {
      if (!/[A-Ga-g]/.test(shown[position])) continue;
      assert.equal(abc[toOriginalPosition(position, insertions)], shown[position], music);
    }
    const line = joinLines(abc);
    assert.equal(line.length, abc.length);
  }
});

const EIGHT = "A8|B8|c8|d8|e8|f8|g8|a8|";
const SEVEN = "A8|B8|c8|d8|e8|f8|g8";
const listNames = (music) =>
  readParts(HEAD + music).parts.map(({ name, barCount }) => `${name}${barCount}`);

test("parties reconnues toutes seules", () => {
  assert.deepEqual(listNames(`|:${EIGHT.slice(0, -1)}:|\n|:${EIGHT.slice(0, -1)}:|`), ["A8", "B8"]);
  // Levée, 1re et 2e fins : elles restent avec leur partie.
  const withEndings = `d2|:${SEVEN}|1 a6d2:|2 a8||\n|:e8|${EIGHT}`;
  assert.deepEqual(listNames(withEndings), ["A9", "B9"]);
  assert.deepEqual(listNames(`|:${SEVEN}|a8::${SEVEN}|a8:|`), ["A8", "B8"]);
  // Sans reprise : par groupes de 8, avec une variante quand ils se ressemblent.
  assert.deepEqual(listNames(EIGHT + SEVEN + "|G8||"), ["A8", "A'8"]);
  assert.deepEqual(listNames(`${EIGHT}g8|e8|${EIGHT.slice(6)}`), ["A8", "B8"]);
});

const listBraces = (music) =>
  readBraces(HEAD + music).braces.map(({ name, first, last }) => `${name} ${first}-${last}`);
/** Accolade `name` de la note `first` à la note `last` ; rend la musique. */
const brace = (music, first, last, name) =>
  getMusic(addBrace(select(createScore(music), first, last), name));

test("aucune accolade sans l’avoir posée", () => {
  assert.deepEqual(listBraces(`|:${SEVEN}|a8:|\n|:${SEVEN}|a8:|`), []);
  // Écrit d'office dans les nouveaux morceaux des versions d'avant.
  assert.deepEqual(listBraces(`P:A\n${EIGHT}`), []);
  assert.deepEqual(listNames(`P:A\n|:${EIGHT}`), ["A8"]);
});

test("poser, renommer et retirer une accolade", () => {
  const music = `${EIGHT}\n${SEVEN}|G8|]`;
  const middle = brace(music, 2, 5, "B'");
  assert.equal(middle, `A8|B8|\nP:B'\nc8|d8|e8|f8|\nP:\ng8|a8|\n${SEVEN}|G8|]`);
  assert.deepEqual(listBraces(middle), ["B' 2-5"]);
  const two = brace(brace(music, 0, 7, "A"), 8, 15, "A'");
  assert.equal(two, `P:A\n${EIGHT}\nP:A'\n${SEVEN}|G8|]\nP:\n`);
  assert.deepEqual(listBraces(two), ["A 0-7", "A' 8-15"]);
  // La nouvelle prend la place : celle d'avant se raccourcit, ou s'en va.
  assert.deepEqual(listBraces(brace(two, 6, 9, "C")), ["A 0-5", "C 6-9", "A' 10-15"]);
  assert.deepEqual(listBraces(brace(two, 0, 15, "A")), ["A 0-15"]);
  const renamed = getMusic(renameBrace(createScore(two), 8, "B"));
  assert.deepEqual(listBraces(renamed), ["A 0-7", "B 8-15"]);
  const removed = getMusic(removeBrace(createScore(two), 0));
  assert.deepEqual(listBraces(removed), ["A' 8-15"]);
  assert.equal(getMusic(removeBrace(createScore(removed), 8)), `${EIGHT}\n${SEVEN}|G8|]\n`);
  // « :: » est coupé en deux.
  assert.match(brace(`|:${SEVEN}|a8::${SEVEN}|a8:|`, 8, 15, "C"), /a8 :\|\nP:C\n\|:A8/);
});

test("accolade : mesures entières, levée, paroles et voix", () => {
  const pickup = `|:A2|${SEVEN}|a6:|`;
  const score = select(createScore(pickup), 1, 8);
  assert.equal(countChosenBars(score), 8);
  assert.deepEqual(listBraces(brace(pickup, 1, 8, "A")), ["A 0-8"]);
  const pairs = createScore("A4B4|c4d4|e4f4|");
  const { start, end } = selectWholeBars(select(pairs, 1, 2));
  assert.equal(pairs.abc.slice(start, end), "A4B4|c4d4");
  const sung = `${EIGHT}\nw: la\n${EIGHT}\nw: la`;
  assert.equal(findBraceProblem(select(createScore(sung), 0, 7)), null);
  assert.match(findBraceProblem(select(createScore(sung), 0, 3)), /lignes entières/);
  assert.match(findBraceProblem(createScore(`V:1\n${EIGHT}`)), /plusieurs voix/);
});

test("lignes de l’éditeur : une accolade commence la sienne, et n’est pas coupée", () => {
  const { abc } = breakLines(HEAD + brace(`${EIGHT}${EIGHT}`, 2, 5, "A"));
  const lines = abc
    .slice(HEAD.length)
    .split("\n")
    .map((line) => line.trim());
  assert.deepEqual(lines.filter(Boolean), [
    "A8|B8|",
    "c8|d8|e8|f8|",
    "g8|a8|",
    "A8|B8|c8|d8|",
    "e8|f8|g8|a8|",
  ]);
});

const unroll = (music, index) => getMusic(unrollRepeats(createScore(music, index)));

test("dérouler les reprises : 1re et 2e fins", () => {
  const simple = `|:${SEVEN}|1 a8:|2 b8||`;
  assert.equal(unroll(simple), `${SEVEN} | a8 |\n${SEVEN} | b8 ||`);
  assert.deepEqual(listNames(simple), ["A9"]);
  assert.deepEqual(listNames(unroll(simple)), ["A8", "A'8"]);
  // La levée de la reprise complète la 1re fin.
  assert.equal(unroll(`|:d2|${SEVEN}|1 a6:|2 b6|]`), `d2|${SEVEN} | a6 d2 |\n${SEVEN} | b6 |]`);
  assert.equal(unrollRepeats(createScore(EIGHT)).isWarning, true);
});

/** Sept mesures d'une autre partie. */
const DOWN = "g8|f8|e8|d8|c8|B8|A8";

test("dérouler les reprises : barres de reprise simples", () => {
  assert.equal(unroll(`|:${SEVEN}|a8:|`), `${SEVEN}|a8 |\n${SEVEN}|a8 |]`);
  // Sans « |: » au début, on reprend depuis le début.
  assert.equal(unroll(`${SEVEN}|a8:|`), `${SEVEN}|a8 |\n${SEVEN}|a8 |]`);
  assert.equal(unroll(`|:d2|${SEVEN}|a6:|`), `d2|${SEVEN}|a6 d2 |\n${SEVEN}|a6 |]`);
  const two = `|:${SEVEN}|a8::${DOWN}|b8:|`;
  assert.deepEqual(listNames(unroll(two)), ["A8", "A'8", "B8", "B'8"]);
  assert.doesNotMatch(unroll(two), /:/);
  const mixed = `|:${SEVEN}|1 a8:|2 b8||\n|:${DOWN}|c8:|`;
  assert.deepEqual(listNames(unroll(mixed)), ["A8", "A'8", "B8", "B'8"]);
});

test("dérouler seulement la partie choisie", () => {
  const two = `|:${SEVEN}|a8:|\n|:${DOWN}|b8:|`;
  assert.equal(unroll(two, 2), `${SEVEN}|a8 |\n${SEVEN}|a8 ||\n|:${DOWN}|b8:|`);
  assert.equal(unroll(two, 10), `|:${SEVEN}|a8:|\n${DOWN}|b8 |\n${DOWN}|b8 |]`);
  const shared = `|:${SEVEN}|a8::${DOWN}|b8:|`;
  assert.deepEqual(listNames(unroll(shared, 2)), ["A8", "A'8", "B8"]);
  assert.deepEqual(listNames(unroll(shared, 10)), ["A8", "B8", "B'8"]);
  const range = createScore(two, 6);
  const { end } = createScore(two, 9).selection;
  range.selection = { ...range.selection, end, isRange: true };
  assert.deepEqual(listNames(getMusic(unrollRepeats(range))), ["A8", "A'8", "B8", "B'8"]);
  assert.equal(describeUnrolling(range), "les 2 reprises choisies");
  assert.equal(describeUnrolling(createScore(two, 2)), "la reprise choisie");
  assert.equal(describeUnrolling(createScore(two)), "tout le morceau");
  const plain = `${EIGHT}\n|:${DOWN}|b8:|`;
  assert.equal(unrollRepeats(createScore(plain, 1)).isWarning, true);
});

test("dérouler : parties nommées par la personne, voix et paroles", () => {
  const named = `P:C\n|:${SEVEN}|1 a8:|2 b8||\nP:D\n|:${SEVEN}|a8:|`;
  assert.deepEqual(listNames(unroll(named)), ["C8", "C'8", "D8", "D'8"]);
  assert.deepEqual(listNames(unroll(named, 1)), ["C8", "C'8", "D8"]);
  // Mesures 2 à 4 seulement, et une accolade qui déborde de la reprise.
  const some = `|:A8|\nP:C\n${SEVEN.slice(3, 11)}|\nP:\n${SEVEN.slice(12)}|a8:|\n|:${DOWN}|b8:|`;
  assert.deepEqual(listBraces(some), ["C 1-3"]);
  assert.deepEqual(listBraces(unroll(some, 0)), ["C 1-3", "C' 9-11"]);
  const wide = `P:A\n|:${SEVEN}|a8:|\n|:${DOWN}|b8:|\nP:\n`;
  assert.deepEqual(listBraces(unroll(wide, 0)), ["A 0-23"]);
  const inside = `P:A\n|:${EIGHT}\nP:B\n${SEVEN}|b8:|`;
  assert.deepEqual(listNames(unroll(inside)), ["A8", "B8", "A'8", "B'8"]);
  assert.equal(unrollRepeats(createScore(`|:${SEVEN}|a8:|\nw: la la`)).isWarning, true);
});

test("copier et coller des notes ou une mesure entière", () => {
  const score = createScore("AB|cd|", 0);
  assert.deepEqual(copySelection(score), {
    s: "A",
    n: 1,
    bar: false,
    unit: [1, 8],
    notes: [{ text: "A", space: "", length: 1 / 8 }],
  });
  assert.equal(getMusic(pasteNotes(score, { s: "g", n: 1 }, "after")), "A gB|cd|");
  assert.equal(getMusic(pasteNotes(score, { s: "g", n: 1 }, "replace")), "gB|cd|");
  assert.equal(getMusic(pasteNotes(score, { s: "ga", n: 2, bar: true }, "after")), "AB| ga |cd|");
  assert.equal(getMusic(pasteNotes(score, { s: "g", n: 1 }, "end")), "AB|cd| g |");
  assert.equal(pasteNotes(score, null, "end").isWarning, true);
});

test("déplacer ou copier une note", () => {
  const score = createScore("A B c d", 0);
  const target = { note: score.notes[2], isAfter: true };
  assert.equal(getMusic(moveSelectionTo(score, target, {})), "B c A  d");
  assert.equal(getMusic(moveSelectionTo(score, target, { isCopy: true })), "A B c A  d");
  assert.equal(moveSelectionTo(score, { note: score.notes[0], isAfter: true }, {}), null);
});

test("se déplacer de note en note et de mesure en mesure", () => {
  const score = createScore("AB|cd|ef", 3);
  const getIndex = ({ selection }) =>
    score.notes.findIndex(({ start }) => start === selection.start);
  assert.equal(getIndex(navigation.selectNextNote(score, 1)), 4);
  assert.equal(getIndex(navigation.selectNextBar(score, 1)), 4);
  assert.equal(getIndex(navigation.selectNextBar(score, -1)), 2);
  assert.equal(getIndex(navigation.selectNextBar(createScore("AB|cd|ef", 2), -1)), 0);
  const extended = navigation.extendSelection(score, -1).selection;
  assert.deepEqual([extended.anchor, extended.cursor], [3, 2]);
  const back = navigation.extendSelection({ ...score, selection: extended }, 1);
  assert.equal(back.selection.isRange, undefined);
});

test("impression : détails, accords et espace entre les lignes au choix", async () => {
  const { preparePrintedAbc } = await load("print/paper");
  const abc = 'X:1\nT:Kesh\nC:Trad\nR:jig\nK:G\n"G"GAB|';
  const print = (options) =>
    preparePrintedAbc(abc, "Moi", { hd: true, ch: true, sp: "n", ...options });
  assert.equal(print({}), 'X:1\n%%staffsep 45\nT:Kesh\nC:Moi\nR:jig\nK:G\n"G"GAB|');
  assert.equal(print({ hd: false, ch: false, sp: "a" }), "X:1\n%%staffsep 75\nT:Kesh\nK:G\nGAB|");
});

// « P:Z » : le lecteur de ces essais prendrait « P:B » pour une note.
test("supprimer une mesure enlève aussi sa barre", () => {
  const remove = (music, index) => getMusic(deleteBar(createScore(music, index)));
  assert.equal(remove("AB|cd|ef|", 2), "AB| ef|");
  assert.equal(remove("AB|cd|ef|]", 4), "AB|cd|]");
  assert.equal(remove("A|Bc|de|", 0), "Bc|de|");
  assert.equal(remove("|:AB|cd|ef:|", 0), "|: cd|ef:|");
  assert.equal(remove("|:AB|cd|ef:|", 4), "|:AB|cd:|");
  assert.equal(remove("AB|cd:|\nP:Z\n|:ef|ga:|", 4), "AB|cd:|\nP:Z\n|: ga:|");
  assert.equal(remove("AB|cd:|\nP:Z\n|:ef|ga:|", 2), "AB:|\nP:Z\n|: ef|ga:|");
  assert.equal(remove("AB|:cd:|ef|", 2), "AB|| ef|");
  assert.equal(deleteBar(createScore("AB|", 0)).isWarning, true);
});

test("supprimer une des deux fins : l'autre perd son numéro, la reprise reste", () => {
  const remove = (music, index) => getMusic(deleteBar(createScore(music, index)));
  assert.equal(remove("|:AB|1cd:|2ef||", 2), "|:AB| ef:|");
  assert.equal(remove("|:AB|1cd:|2ef||", 4), "|:AB| cd:|");
  assert.equal(remove("|:AB|1cd:|2ef|]\n", 2), "|:AB| ef:|\n");
  assert.equal(remove("|:AB|1cd:|2ef||\nP:Z\n|:ga:|", 4), "|:AB| cd:|\nP:Z\n|: ga:|");
  assert.equal(remove("|:AB|1cd:|2ef|:ga:|", 2), "|:AB| ef:: ga:|");
  // Une fin de deux mesures garde son numéro.
  assert.equal(remove("|:AB|1cd|ef:|2ga||", 2), "|:AB|1 ef:|2ga||");
  assert.equal(remove("|:AB|1cd|ef:|2ga||", 4), "|:AB|1cd:|2 ga||");
  // La 2e fin est vide, tout au bout.
  assert.equal(remove("|:AB|1cd:|2 ||", 2), "|:AB:|");
  // Trois fins : les suivantes sont renumérotées.
  assert.equal(remove("|:A|1B:|2c:|3d||", 1), "|:A|1 c:|2 d||");
  assert.equal(remove("|:A|1B:|2c:|3d||", 2), "|:A|1B:|2 d||");
  assert.equal(remove("|:A|1B:|2c:|3d||", 3), "|:A|1B:|2c:|");
});

test("mesures vides : trouvées, puis enlevées", () => {
  const clean = (music) => getMusic(removeEmptyBars(createScore(music)));
  assert.equal(countEmptyBars(createScore("AB|cd:|\n|:ef||\nP:Z\n|:ga|]")), 0);
  assert.equal(countEmptyBars(createScore("AB|\n|1cd:|2ef||")), 0);
  assert.equal(countEmptyBars(createScore("AB|1 :|2 ||")), 2);
  assert.equal(clean("|:AB|1 :|2ef||"), "|:AB| ef:|");
  assert.equal(clean("|:AB| :|2ef||"), "|:AB:|2 ef||");
  assert.equal(clean("|:AB|1cd:|2 ||"), "|:AB| cd:|");
  assert.equal(clean("AB| |cd|"), "AB| cd|");
  assert.equal(removeEmptyBars(createScore("AB|cd|")), null);
});

test("notes copiées : leur place suit le texte qui change", () => {
  const follow = (before, after) => {
    const start = before.indexOf("cde");
    const range = followRange({ start, end: start + 3 }, before, after);
    return range && after.slice(range.start, range.end) + range.start;
  };
  assert.equal(follow("AB cde fg", "AB cde fgab"), "cde3");
  assert.equal(follow("AB cde fg", "ABB cde fg"), "cde4");
  assert.equal(follow("AB cde fg", "A cde fg"), "cde2");
  assert.equal(follow("AB cde fg", "A cde g"), "cde2");
  assert.equal(follow("AB cde fg", "AB cde cde fg"), "cde3");
  assert.equal(follow("AB cde fg", "AB c^de fg"), null);
  assert.equal(follow("AB cde fg", "AB fg"), null);
  assert.equal(follow("AB cde fg cde", "AB fg cde"), null);
});

test("coller remplace la même durée, sans toucher aux barres", () => {
  const paste = (from, last, to, index) => {
    const copied = copySelection(select(createScore(from), 0, last));
    return getMusic(pasteNotes(createScore(to, index), copied, "replace"));
  };
  assert.equal(paste("ABcd", 3, "GGGG FFFF|EEEE", 4), "GGGG ABcd|EEEE");
  assert.equal(paste("ABcd", 3, "GGGG FFFF|EEEE", 6), "GGGG FFAB|cdEE");
  // 4 croches à la place de 2 noires, 2 noires à la place de 4 croches.
  assert.equal(paste("ABcd", 3, "G2 F2 E2 D2|", 1), "G2 ABcd D2|");
  assert.equal(paste("A2 B2", 1, "GGGG FFFF|", 0), "A2 B2 FFFF|");
  // La dernière note remplacée dépasse : elle est raccourcie.
  assert.equal(paste("ABc", 2, "G2 F2 E2|", 0), "ABc F E2|");
  assert.equal(paste("A", 0, "G4 E2|", 0), "A G3 E2|");
  // Une note copiée traverse une barre : coupée et liée.
  assert.equal(paste("A4", 0, "GGFF|EEDD|", 2), "GGA2-|A2DD|");
  assert.equal(paste("AB|cd", 3, "GG GG|EEEE", 0), "AB cd|EEEE");
  // Triolet : 3 notes à la place d'une noire.
  assert.equal(paste("(3ABc", 2, "G2 F2|", 0), "(3ABc F2|");
  // La fin de la partition arrive avant la fin de la copie.
  assert.equal(paste("ABcd", 3, "GG|EE|", 2), "GG|ABcd|");
  // Plusieurs notes choisies : exactement celles-là.
  const chosen = select(createScore("GGGG|EE"), 0, 2);
  const copied = copySelection(select(createScore("AB"), 0, 1));
  assert.equal(getMusic(pasteNotes(chosen, copied, "replace")), "ABG|EE");
  // Copie d'une partition écrite en doubles croches (L:1/16).
  const other = createScore("A2B2", null, { head: "X:1\nL:1/16\nK:G\n" });
  other.notes.forEach((note) => (note.length /= 2));
  const inSixteenths = copySelection(select(other, 0, 1));
  assert.equal(getMusic(pasteNotes(createScore("G2F2", 0), inSixteenths, "replace")), "ABF2");
});

test("partition annotée : chaque partie commence sur sa ligne", () => {
  const head = "M:4/4\nL:1/8\nK:D\n";
  const inside = `${head}|:A8|B8|A8|B8:| |:d8|e8|d8|e8:|\n`;
  const changed = startPartsOnNewLine(inside);
  assert.equal(changed, `${head}|:A8|B8|A8|B8:|\n|:d8|e8|d8|e8:|\n`);
  assert.equal(startPartsOnNewLine(changed), changed);
  const sung = `${inside}w:la la\n`;
  assert.equal(startPartsOnNewLine(sung), sung);
});

test("plusieurs voix : les parties sont celles de la première, sans décaler le texte", () => {
  const part = (note) => `|:${`${note}8|`.repeat(8).slice(0, -1)}:|`;
  const abc = `M:4/4\nL:1/8\nK:D\nV:1\n${part("A")}\nV:2\n${part("D")}\nV:1\n${part("d")}\nV:2\n${part("F")}\n`;
  const kept = keepFirstVoice(abc);
  assert.equal(kept.length, abc.length);
  assert.deepEqual(
    readParts(kept).parts.map(({ name, barCount }) => name + barCount),
    ["A8", "B8"],
  );
  assert.equal(kept.indexOf("d8"), abc.indexOf("d8"));
  const single = "K:D\nA8|B8|";
  assert.equal(keepFirstVoice(single), single);
});

test("double note : chaque note se règle seule, ou les deux ensemble", async () => {
  const { selectHead, toggleDouble } = await load("editor/operations/double-note");
  const { deleteSelection } = await load("editor/operations/add");
  const added = toggleDouble(createScore("A2 B2 c2 d2|", 0));
  assert.equal(getMusic(added), "[Ac]2 B2 c2 d2|");
  assert.equal(added.head, 1);
  const both = createScore("[Ac]2 B2 c2 d2|", 0);
  const choose = (head) => ({ ...both, head: selectHead(both, head).head });
  assert.equal(getMusic(moveNote(choose("1"), 2)), "[Ae]2 B2 c2 d2|");
  assert.equal(getMusic(moveNote(choose("0"), -1)), "[Gc]2 B2 c2 d2|");
  assert.equal(getMusic(moveNote(choose("0"), 2)), "[dc]2 B2 c2 d2|", "saute l’autre note");
  assert.equal(getMusic(moveNote(choose(""), 1)), "[Bd]2 B2 c2 d2|");
  assert.equal(getMusic(setAccidental(choose("1"), "^")), "[A^c]2 B2 c2 d2|");
  assert.equal(getMusic(deleteSelection(choose("0"))), "c2 B2 c2 d2|");
  assert.equal(getMusic(toggleDouble(both)), "A2 B2 c2 d2|");
});

test("parenthèses : une note ou un groupe, sans changer la musique", async () => {
  const { toggleOptional } = await load("editor/operations/optional");
  const { transposeAbc } = await import("../../src/js/shared/music/transpose-abc.js");
  const { readMeasures } = await import("../../src/js/shared/abc/measures.js");
  const { readMelody } = await import("../../src/js/shared/music/abc-melody.js");
  const plain = "GABc d2 (3efg|";
  const score = createScore(plain);
  const { start, end } = score.notes[1];
  const one = toggleOptional({ ...score, selection: { start, end } });
  assert.equal(getMusic(one), "G!opt!ABc d2 (3efg|");
  const group = toggleOptional(select(score, 1, 5));
  assert.equal(getMusic(group), "G!opt!A!opt!B!opt!c !opt!d2 (3!opt!efg|");
  assert.equal(
    group.selection.end - group.selection.start,
    "!opt!".length * 5 + "ABc d2 (3e".length,
  );
  const removed = toggleOptional({
    ...score,
    abc: one.abc,
    selection: one.selection,
    notes: [{ start, end: one.selection.end, textStart: start, textEnd: one.selection.end }],
  });
  assert.equal(getMusic(removed), plain);
  assert.equal(readMeasures(group.abc)[0].length, readMeasures(score.abc)[0].length);
  assert.deepEqual(readMelody(group.abc), readMelody(score.abc));
  assert.match(transposeAbc(one.abc, { semi: 2 }).abc, /A!opt!Bcd/);
});

test("accolade sans lettre", async () => {
  const { UNNAMED } = await import("../../src/js/shared/abc/parts.js");
  const music = brace(`${EIGHT}${EIGHT}`, 0, 7, UNNAMED);
  assert.match(music, /^P:%\n/);
  assert.deepEqual(listBraces(music), ["% 0-7"]);
});

test("tablature : la corde choisie est écrite dans l'ABC, et suit une transposition", async () => {
  const strings = await import("../../src/js/shared/abc/strings.js");
  const { transposeAbc } = await import("../../src/js/shared/music/transpose-abc.js");
  const mandolin = strings.STRINGS.man;
  assert.equal(strings.getStringToWrite(mandolin, 69, 1), null);
  assert.equal(strings.getStringToWrite(mandolin, 69, 2), 62);
  assert.equal(strings.setStringMark("~", 55), "~!string=G,!");
  assert.equal(strings.setStringMark("~!string=G,!"), "~");
  assert.equal(strings.readStringMark("!string=G,!A"), 55);
  assert.equal(strings.findString(mandolin, 69, 62), 2);
  assert.equal(strings.findString(mandolin, 60, 62), 3);
  assert.equal(strings.findString(mandolin, 50), -1);

  const score = createScore("GABc d2", 1);
  const replaced = replacePitch(score, { ...fromMidi(69, { F: 1 }), openString: 62 });
  assert.equal(getMusic(replaced), "G!string=D!ABc d2");
  const again = createScore("G!string=D!ABc d2");
  assert.match(transposeAbc(again.abc, { semi: 2 }).abc, /A!string=D!Bcd/);
});

test("tablature : un chiffre donne sa hauteur, sans changer les autres notes de la mesure", async () => {
  const { keepPitches } = await load("editor/operations/keep-pitches");
  const { listNotes } = await import("../../src/js/features/tablature/model/abc-notes.js");
  const read = (abc, index) => {
    const score = createScore(abc.slice(HEAD.length), index);
    const heard = listNotes(score.abc);
    score.notes.forEach((note, order) => (note.pitches = [heard[order].pitch]));
    return score;
  };
  const type = (music, index, midi) => {
    const before = read(HEAD + music, index);
    const keep = keepPitches(before, midi, { isReplacing: true });
    let score = read(replacePitch(before, fromMidi(midi, before.signature)).abc, index);
    let next = keep(score);
    while (next) {
      score = read(next.abc, index);
      next = next.followUps[0](score);
    }
    return score.abc.slice(HEAD.length);
  };
  assert.equal(type("^cBcd", 2, 72), "^cB=cd");
  assert.equal(type("^cBcd", 0, 74), "dB^cd");
  assert.equal(type("GABc", 1, 71), "GBBc");
});

test("tablature : deux chiffres tapés vite donnent une seule case", async () => {
  const { createFretTyping } = await load("editor/tablature/fret-typing");
  const typing = createFretTyping();
  assert.deepEqual(typing.read(1, "a", 0), { fret: 1, isNext: false });
  typing.follow("b");
  assert.deepEqual(typing.read(2, "b", 300), { fret: 12, isNext: true });
  assert.deepEqual(typing.read(3, "b", 5000), { fret: 3, isNext: false });
  assert.deepEqual(typing.read(5, "b", 5100), { fret: 5, isNext: false });
  assert.deepEqual(typing.read(0, "c", 5200), { fret: 0, isNext: false });
  assert.deepEqual(typing.read(7, "c", 5300), { fret: 7, isNext: false });
});

test("tablature : touches du clavier, chiffres du haut d'un clavier AZERTY compris", async () => {
  const { findTabAction } = await load("editor/shortcuts/tablature-keys");
  const done = [];
  const names = ["typeDigit", "changeString", "moveToString", "advance", "goBack", "startAdding"];
  const cursor = Object.fromEntries(
    names.map((name) => [name, (value) => done.push([name, value])]),
  );
  const press = (key, code = key, others = {}) => {
    const action = findTabAction({ key, code, ...others }, cursor);
    action?.();
    return Boolean(action);
  };
  assert.ok(press("&", "Digit1"));
  assert.ok(press("7", "Numpad7"));
  assert.ok(press("ArrowUp"));
  assert.ok(press("ArrowDown", "ArrowDown", { shiftKey: true }));
  assert.ok(!press("t", "KeyT"));
  assert.ok(!press("z", "KeyZ", { metaKey: true }));
  assert.deepEqual(done, [
    ["typeDigit", 1],
    ["typeDigit", 7],
    ["changeString", -1],
    ["moveToString", 1],
  ]);
});

test("tablature : corde de chaque note d'une double note", async () => {
  const { listHeadStrings } = await load("editor/tablature/head-strings");
  const { STRINGS } = await import("../../src/js/shared/abc/strings.js");
  const read = (music, pitches) => {
    const { abc, notes } = createScore(music);
    return listHeadStrings(abc, { ...notes[0], pitches }, STRINGS.man);
  };
  assert.deepEqual(read("[AD]2", [62, 69]), [1, 2]);
  assert.deepEqual(read("A2", [69]), [1]);
  assert.deepEqual(read("z2", []), []);
});

test("décaler toute la partition : octave, note, accords, agréments et textes", () => {
  const music = '"Am"A,2 {c}^f z [GB]2 | ~g!trill!c\'';
  const shift = (steps) => getMusic(shiftNotes(createScore(music), steps));
  assert.equal(shift(7), "\"Am\"A2 {c'}^f' z [gb]2 | ~g'!trill!c''");
  assert.equal(shift(-1), '"Am"G,2 {B}e z [FA]2 | ~f!trill!b');
  const back = shiftNotes({ ...createScore(music), ...shiftNotes(createScore(music), 7) }, -7);
  assert.ok(back);
});

test("décaler : seulement les notes choisies, et rien sans note", () => {
  const score = select(createScore("ABcd"), 1, 2);
  const result = shiftNotes(score, 7);
  assert.equal(getMusic(result), "Abc'd");
  assert.deepEqual(result.selectNotes, [1, 2]);
  assert.equal(getMusic(shiftNotes(createScore("A^Bcd", 1), 7)), "A^bcd");
  const double = { ...createScore("[^GB]2 c", 0), head: 0 };
  assert.equal(getMusic(shiftNotes(double, 7)), "[^gB]2 c");
  assert.equal(shiftNotes(createScore("z4"), 7).isWarning, true);
});

test("ligatures : un triolet reste entier et séparé des notes voisines", () => {
  const regrouped = (music) => getMusic(regroup(createScore(music, 0)));
  assert.equal(regrouped("A,2A,(3G,A,B,DGF"), "A,2 A, (3G,A,B, DGF");
  assert.equal(regrouped("B2 (3ABcde fg"), "B2 (3ABc defg");
});

test("barres des croches : relier, séparer, avec avant ou après", () => {
  const eighths = createScore("AB cd ef ga");
  assert.equal(getMusic(joinChosen(select(eighths, 1, 4))), "A Bcde f ga");
  assert.equal(getMusic(splitChosen(select(eighths, 0, 2))), "A B cd ef ga");
  assert.equal(getMusic(splitChosen(createScore("ABcd", 1))), "A B cd");
  assert.equal(getMusic(toggleBeam(createScore("AB cd", 2), -1)), "ABcd");
  assert.equal(getMusic(toggleBeam(createScore("ABcd", 2), -1)), "AB cd");
  assert.equal(toggleBeam(createScore("A2B", 0)).isWarning, true);
  assert.equal(toggleBeam(createScore("AB", 0), -1).isWarning, true);
  assert.equal(joinChosen(select(createScore("A2 B2"), 0, 1)).isWarning, true);
});

test("barres des croches : refaire les groupes, partout ou sur ce qui est choisi", () => {
  const score = createScore("A Bcdefga|ABc defga|");
  assert.equal(getMusic(groupBeams(score, "auto")), "ABcd efga|ABcd efga|");
  assert.equal(
    getMusic(groupBeams(createScore("ABcdefga|ABcdefga|", 9), "2")),
    "ABcdefga|AB cd ef ga|",
  );
  assert.equal(getMusic(groupBeams(select(createScore("ABcdefga"), 0, 3), "2")), "AB cdefga");
  assert.equal(getMusic(groupBeams(select(createScore("ABcdefga"), 1, 6), "3")), "ABcd efga");
  assert.equal(getMusic(groupBeams(createScore("ABcdef"), "3")), "ABc def");
  assert.equal(getMusic(groupBeams(createScore("AB c/d/e/f/ g2ab"), "auto")), "AB c/d/e/f/ g2 ab");
  assert.equal(getMusic(groupBeams(createScore("A3/2 B/ c3/2 d/ e4"), "auto")), "A3/2B/ c3/2d/ e4");
});

test("changer la hauteur garde les barres corrigées à la main", () => {
  assert.deepEqual(moveNote(createScore("A Bcd", 0), 1).followUps, []);
  assert.equal(setLength(createScore("A Bcd", 0), [1, 4]).followUps.length, 1);
});
