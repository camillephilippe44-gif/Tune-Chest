/** Chansons : accords dans le texte, mise en forme, transposition, traits au stylet, taille du texte. */
import { groupVersions } from "../../src/js/features/songs/find/lyrics-search.js";
import assert from "node:assert/strict";
import test from "node:test";

const { isChord, isChordLine, getPartTitle } =
  await import("../../src/js/features/songs/song-text.js");
const { hashText, readLyrics, storeChordsInText, writeLyrics } =
  await import("../../src/js/features/songs/lyrics-model.js");
const { chooseSpelling, readKeyChord, transposeLyrics, transposeText } =
  await import("../../src/js/features/songs/transposition.js");
const { LyricsDocument } = await import("../../src/js/features/songs/editor/lyrics-document.js");
const { findWord, moveChord } = await import("../../src/js/features/songs/editor/word-chords.js");
const { chooseLayout, findLargestSize } =
  await import("../../src/js/features/songs/view/text-layout.js");
const { addPoint, isTouching, toTracePoint } =
  await import("../../src/js/shared/ink/trace-points.js");

const BOLD = '{"b":1}';
const createModel = (text) => ({
  text,
  formats: [...text].map(() => ""),
  alignments: text.split("\n").map(() => ""),
});

test("reconnaît les accords, et pas les mots qui leur ressemblent", () => {
  for (const chord of ["Am", "F#m7", "C/E", "Gsus4", "N.C.", "%", "|", "x2"]) {
    assert.equal(isChord(chord), true, chord);
  }
  for (const word of ["Amour", "De", "Face", "le"]) assert.equal(isChord(word), false, word);
  assert.equal(isChordLine("| Am | G | x2"), true);
  assert.equal(isChordLine("Am stram gram"), false);
});

test("reconnaît un titre de partie, sans le confondre avec un accord", () => {
  assert.equal(getPartTitle("## Refrain"), "Refrain");
  assert.equal(getPartTitle("[Couplet 2]"), "Couplet 2");
  assert.ok(!getPartTitle("[Am]"));
});

test("les accords écrits au-dessus passent devant leur mot", () => {
  const { text } = storeChordsInText(createModel("Am        G\nQuand je pars au loin"));
  assert.equal(text, "[Am]Quand je [G]pars au loin");
});

test("la mise en forme est relue telle quelle, sauf si le texte a changé ailleurs", () => {
  const song = {};
  const model = createModel("Oh hé\nhisse");
  model.formats.fill(BOLD, 0, 2);
  model.alignments[1] = "c";
  writeLyrics(song, model);
  assert.equal(JSON.parse(song.lfm).h, hashText("Oh hé\nhisse"));
  assert.deepEqual(readLyrics(song), model);
  assert.deepEqual(readLyrics({ ...song, ltx: "Oh hé\nho" }).formats.filter(Boolean), []);
});

test("sans mise en forme, la chanson ne garde que son texte", () => {
  const song = { lfm: "ancienne" };
  writeLyrics(song, createModel("la la"));
  assert.deepEqual(song, { ltx: "la la" });
});

test("lit la tonalité en français ou en anglais", () => {
  const keys = { "Ré m": "Dm", "Sol mineur": "Gm", Am: "Am", Do: "C", "si b": "Bb" };
  for (const [key, chord] of Object.entries(keys)) assert.equal(readKeyChord(key), chord, key);
  assert.equal(readKeyChord("?"), null);
});

test("choisit bémols ou dièses selon la tonalité d'arrivée", () => {
  assert.equal(chooseSpelling("Am", 1), "f");
  assert.equal(chooseSpelling("C", 2), "s");
  assert.equal(chooseSpelling("C", 0), null);
});

test("transpose les accords, pas les paroles ni les titres de partie", () => {
  assert.equal(transposeText("[Am]Belle [G]Aube", 2), "[Bm]Belle [A]Aube");
  assert.equal(transposeText("## A la fin", 2), "## A la fin");
  assert.equal(transposeText("Am  G  x2", 2), "Bm  A  x2");
});

test("transposer garde la mise en forme de chaque lettre", () => {
  const model = createModel("[G]oh hé");
  model.formats.fill(BOLD, 3, 5);
  const { text, formats } = transposeLyrics(model, 1, null);
  assert.equal(text, "[Ab]oh hé");
  assert.equal([...text].filter((_, i) => formats[i]).join(""), "oh");
});

test("trouve le mot touché et son accord", () => {
  const text = "## Refrain\nOh [G]hisse et";
  const found = findWord(text, text.indexOf("sse"));
  assert.deepEqual([found.word, found.chord], ["hisse", "G"]);
  assert.equal(findWord(text, 4), null);
});

test("décale un accord lettre par lettre, sans quitter sa ligne", () => {
  const place = { start: 0, wordStart: 3 };
  assert.equal(moveChord(createModel("[G]oh"), place, 1).model.text, "o[G]h");
  assert.equal(moveChord(createModel("[G]oh"), place, -1), null);
});

test("annule et rétablit un changement", () => {
  let saved = 0;
  const song = { ltx: "un" };
  const lyrics = new LyricsDocument(song, () => saved++);
  lyrics.remember();
  lyrics.setModel(createModel("un deux"));
  lyrics.save();
  assert.equal(song.ltx, "un deux");
  lyrics.undo();
  assert.equal(lyrics.text, "un");
  assert.equal(lyrics.canUndo, false);
  lyrics.redo();
  assert.equal(lyrics.text, "un deux");
  assert.ok(saved > 0);
});

test("trouve la plus grande taille, et le meilleur nombre de colonnes", () => {
  const size = findLargestSize((candidate) => candidate <= 30);
  assert.ok(size > 29.7 && size <= 30);
  assert.equal(
    findLargestSize(() => false),
    0,
  );
  const sizes = { 1: 10, 2: 18, 3: 18.1, 4: 12 };
  const layout = chooseLayout((columns) => ({ size: sizes[columns], cutLines: 0 }));
  assert.equal(layout.columns, 2);
});

test("plein écran : une ligne n'est coupée que si le texte serait illisible", () => {
  const measure = (wholeSize) => (columns, keepsLines) =>
    keepsLines ? { size: wholeSize, cutLines: 0 } : { size: 20, cutLines: 0.1 };
  assert.equal(chooseLayout(measure(12)).keepsLines, true);
  assert.equal(chooseLayout(measure(5)).keepsLines, false);
});

test("un trait suit la taille du texte, et la gomme le retrouve", () => {
  const box = { left: 100, top: 50, width: 20 };
  const pen = { clientX: 110, clientY: 60, pointerType: "pen", pressure: 0.5 };
  assert.deepEqual(toTracePoint(pen, box, 100), [50, 50, 0.5]);
  const points = [[50, 50]];
  addPoint(points, [50.5, 50], 2);
  assert.equal(points.length, 1);
  addPoint(points, [100, 50], 2);
  assert.equal(points.length, 2);
  const place = { left: 100, top: 50, scaleX: 0.2, scaleY: 0.2 };
  assert.equal(isTouching(points, { clientX: 112, clientY: 62 }, place), true);
  assert.equal(isTouching(points, { clientX: 200, clientY: 60 }, place), false);
});

test("partition : les paroles se répartissent sous chaque ligne de musique", async () => {
  const { addLyrics, countNotes, getFirstVerse, separateLyrics, splitSyllables } =
    await import("../../src/js/features/songs/score/score-lyrics.js");
  assert.equal(countNotes('"Am"A2 [CEG]2 z2 {g}B |[1 ^c\'!trill!d:|'), 5);
  assert.deepEqual(splitSyllables("A-ma-zing grace_"), ["A-", "ma-", "zing", "grace", "_"]);
  const score = "X:1\nK:G\nD2|G4 BG|\nB4 A2|";
  assert.equal(
    addLyrics(score, "A-ma-_zing grace how\n\nI once"),
    "X:1\nK:G\nD2|G4 BG|\nw: A-ma-_ zing\nw: I once\nB4 A2|\nw: grace how\nw: *",
  );
  assert.equal(addLyrics(score, " "), score);
  assert.deepEqual(separateLyrics("K:G\nGA|\nw: la la\n"), { abc: "K:G\nGA|\n", lyrics: "la la" });
  assert.equal(getFirstVerse("# Refrain\n[G]Hey [C]ho\n\nSuite"), "Hey ho");
});

test("chaque chanson garde ses réglages d'affichage, sans changer ceux des autres", async () => {
  const settings = await import("../../src/js/features/songs/view-settings.js");
  const [ballad, reel] = [{ id: "g1", capo: 2 }, { id: "g2" }];
  const usualSize = settings.getTextSize(reel);
  settings.setTextSize(ballad, 32);
  settings.setShownPart(ballad, settings.LYRICS);
  settings.toggleChords(ballad);
  assert.equal(settings.getTextSize(ballad), 32);
  assert.equal(settings.getShownPart(ballad), settings.LYRICS);
  assert.equal(settings.areChordsHidden(ballad), true);
  assert.equal(settings.getTextSize(reel), usualSize);
  assert.equal(settings.getShownPart(reel), settings.BOTH);
  assert.equal(settings.areChordsHidden(reel), false);
});

test("capo : la case choisie ici passe devant celle des infos, qui reste intacte", async () => {
  const settings = await import("../../src/js/features/songs/view-settings.js");
  const song = { id: "g3", capo: 2 };
  assert.equal(settings.getChosenCapo(song), 0);
  settings.enableCapo(song, true);
  assert.equal(settings.getChosenCapo(song), 2);
  settings.setOwnCapoFret(song, 5);
  assert.equal(settings.getChosenCapo(song), 5);
  assert.equal(song.capo, 2);
  settings.setOwnCapoFret(song, 0);
  assert.equal(settings.getChosenCapo(song), 2);
});

test("paroles trouvées : une version par texte, le bon titre et la plus chantée d'abord", () => {
  const sing = (words) => `${words}\n`.repeat(12);
  const versions = groupVersions(
    [
      { trackName: "Autre titre", artistName: "Zoé", plainLyrics: sing("tout autre chose") },
      { trackName: "La Chanson", artistName: "Ana", plainLyrics: sing("un beau matin") },
      { trackName: "La chanson", artistName: "Bob", plainLyrics: sing("par un soir d'été") },
      { trackName: "la chanson", artistName: "Cléo", plainLyrics: sing("Par un soir d'été,") },
      { trackName: "La chanson", artistName: "Dan", plainLyrics: "trop court" },
      { trackName: "La chanson", artistName: "Eve", plainLyrics: null },
    ],
    "la chanson",
  );
  assert.deepEqual(
    versions.map(({ artists }) => artists),
    [["Bob", "Cléo"], ["Ana"], ["Zoé"]],
  );
});

test("une chanson n'est montrée qu'une fois, avec les endroits où elle est", async () => {
  const { chooseVersion, EVERYWHERE, filterByPlace, groupByTitle, listPlaces, OWN } =
    await import("../../src/js/features/songs/song-places.js");
  const own = [{ title: "Wild Rover" }, { title: "Hallelujah", sub: "Cohen" }];
  const bands = [
    { id: "a", name: "A", songs: [{ title: "wild rover", sub: "Trad" }, { title: "Zombie" }] },
    { id: "b", name: "B", songs: [{ title: "Wild Rover" }, { title: "Hallelujah", sub: "Autre" }] },
  ];
  const entries = groupByTitle(listPlaces(own, bands));
  const describe = ({ title, versions }) => [title, ...versions.map(({ place }) => place.id)];
  assert.deepEqual(entries.map(describe), [
    ["Hallelujah", OWN],
    ["Hallelujah", "band-b"],
    ["Wild Rover", OWN, "band-a", "band-b"],
    ["Zombie", "band-a"],
  ]);
  assert.equal(filterByPlace(entries, EVERYWHERE).length, 4);
  assert.deepEqual(
    filterByPlace(entries, "band-a").map(({ title }) => title),
    ["Wild Rover", "Zombie"],
  );
  assert.equal(chooseVersion(entries[2], "band-a").song, bands[0].songs[0]);
  assert.equal(chooseVersion(entries[2], EVERYWHERE).song, own[0]);
});

test("la tonalité affichée suit le capo et la transposition d'une chanson", async () => {
  const settings = await import("../../src/js/features/songs/view-settings.js");
  const { getPlayedKey } = await import("../../src/js/features/songs/transposition.js");
  const { provide } = await import("../../src/js/bridges/registry.js");
  const band = { songs: [] };
  provide({ listBands: () => [band], canUseCapoInBand: () => false });
  const songs = ["Em", "Ré m", "E dor", ""].map((key, index) => ({
    id: `k${index}`,
    key,
    capo: 2,
  }));
  assert.deepEqual(songs.map(getPlayedKey), ["Em", "Ré m", "E dor", ""]);
  for (const song of songs) settings.enableCapo(song, true);
  assert.deepEqual(songs.map(getPlayedKey), ["Dm", "Cm", "D dor", ""]);
  settings.setTransposition(songs[0], 2);
  assert.equal(getPlayedKey(songs[0]), "Em");
  // Dans un groupe où je joue du violon, mon capo ne compte plus.
  band.songs.push(songs[1]);
  assert.equal(getPlayedKey(songs[1]), "Ré m");
});
