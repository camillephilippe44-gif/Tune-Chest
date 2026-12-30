/** Une seule police et une seule taille par chanson, à l'écran et dans l'éditeur. */
import assert from "node:assert/strict";
import test from "node:test";

const { evenOutLetters } = await import("../../src/js/features/songs/even-letters.js");
const { LyricsDocument } = await import("../../src/js/features/songs/editor/lyrics-document.js");

const createModel = (text, ...ranges) => {
  const formats = [...text].map(() => "");
  for (const [found, format] of ranges) {
    const start = text.indexOf(found);
    formats.fill(JSON.stringify(format), start, start + found.length);
  }
  return { text, formats, alignments: text.split("\n").map(() => "") };
};

test("la taille et la police de la plupart des lettres deviennent celles de tout le texte", () => {
  const model = createModel("un\ndeux trois quatre", ["deux trois quatre", { f: "a", z: "l" }]);
  const { model: even, songFormat } = evenOutLetters(model, { al: "c" });
  assert.deepEqual(songFormat, { al: "c", f: "a", z: "l" });
  assert.ok(even.formats.every((format) => format === ""));
  assert.equal(even.text, model.text);
});

test("quelques mots plus gros reprennent la taille du reste, et gardent gras et couleur", () => {
  const model = createModel("un\ndeux trois quatre", ["un", { c: "r", z: "x", b: 1 }]);
  const { model: even, songFormat } = evenOutLetters(model, { z: "s" });
  assert.deepEqual(songFormat, { z: "s" });
  assert.equal(even.formats[0], '{"c":"r","b":1}');
});

test("les titres de partie et les accords ne comptent pas", () => {
  const model = createModel(
    "## Un très long refrain\n[Am7]la",
    ["## Un très long refrain", { z: "x" }],
    ["[Am7]", { z: "x" }],
  );
  assert.deepEqual(evenOutLetters(model, undefined).songFormat, {});
});

test("un texte sans mise en forme reste le même", () => {
  const model = createModel("la la");
  assert.equal(evenOutLetters(model, undefined).model, model);
});

test("éditeur : police et taille pour toute la chanson, gras pour la sélection", () => {
  const song = { ltx: "un deux" };
  const lyrics = new LyricsDocument(song, () => {});
  lyrics.select(0, 2);
  lyrics.setFormat("z", "l");
  assert.deepEqual(song.lst, { z: "l" });
  assert.equal(song.lfm, undefined);
  lyrics.setFormat("b", 1);
  assert.deepEqual(JSON.parse(song.lfm).r, [[0, 2, { b: 1 }]]);
});
