/** Plusieurs paroles pour une chanson (src/js/features/songs/lyrics-versions.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  addVersion,
  chooseVersion,
  getShownLyrics,
  hasLyrics,
  listVersions,
  removeVersion,
  setDefaultVersion,
} from "../../src/js/features/songs/lyrics-versions.js";

const createSong = (id) => ({ id, title: "Essai", ltx: "Couplet\nRefrain" });
const readText = (song) => getShownLyrics(song).ltx;

test("une seule version : la chanson elle-même", () => {
  const song = createSong("a");
  assert.equal(getShownLyrics(song), song);
  assert.equal(hasLyrics(song), true);
});

test("raccourcir une copie ne touche pas aux paroles principales", () => {
  const song = createSong("b");
  const version = addVersion(song, "Refrain", { isCopy: true });
  assert.equal(readText(song), "Couplet\nRefrain");
  version.ltx = "Refrain";
  assert.equal(readText(song), "Refrain");
  assert.equal(song.ltx, "Couplet\nRefrain");
  chooseVersion(song, "main");
  assert.equal(readText(song), "Couplet\nRefrain");
});

test("sans choix, on voit les paroles par défaut ; mon choix passe devant", () => {
  const song = createSong("c");
  const { id } = addVersion(song, "Complet");
  assert.equal(hasLyrics(song), false);
  song.lys[0].ltx = "Tout";
  chooseVersion(song, "");
  assert.equal(readText(song), song.ltx);
  setDefaultVersion(song, id);
  assert.equal(readText(song), "Tout");
  chooseVersion(song, "main");
  assert.equal(readText(song), song.ltx);
  assert.deepEqual(
    listVersions(song).map(({ isShown, isDefault }) => [isShown, isDefault]),
    [
      [true, false],
      [false, true],
    ],
  );
});

test("supprimer des paroles ramène aux principales", () => {
  const song = createSong("d");
  const { id } = addVersion(song, "Refrain", { isCopy: true });
  setDefaultVersion(song, id);
  removeVersion(song, id);
  assert.equal(getShownLyrics(song), song);
  assert.equal("lys" in song || "lyd" in song, false);
});
