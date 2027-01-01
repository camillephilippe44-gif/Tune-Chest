/** Noms des fichiers du dossier commun (features/common-folder/file-names.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  findSort,
  readFileName,
  takeBatch,
  writeFileName,
} from "../../src/js/features/common-folder/file-names.js";

const id = "1767300000000";

test("le nom du fichier garde le numéro de l'enregistrement", () => {
  const fileName = writeFileName({ id, name: "Été : reel / chez Léa ~ 2" }, "mp3");
  assert.match(fileName, /^Été reel chez Léa 2 ~\w+\.mp3$/);
  assert.deepEqual(readFileName(fileName), { id, name: "Été reel chez Léa 2" });
  // Fichiers ajoute un chiffre quand le nom existe déjà.
  assert.equal(readFileName(fileName.replace(".mp3", " 2.mp3")).id, id);
  assert.equal(readFileName(writeFileName({ id, name: "" }, "mp4")).id, id);
});

test("un fichier venu d'ailleurs n'a pas de numéro", () => {
  assert.deepEqual(readFileName("Mon_reel.m4a"), { id: "", name: "Mon reel" });
  assert.equal(writeFileName({ id: "abc", name: "Jig" }, "wav"), "Jig.wav");
});

test("sons, vidéos, et le reste", () => {
  assert.equal(findSort({ name: "a.MP3" }), "audio");
  assert.equal(findSort({ name: "a.mov" }), "video");
  assert.equal(findSort({ name: "a.webm", type: "video/webm" }), "video");
  assert.equal(findSort({ name: "liste.pdf", type: "application/pdf" }), "");
});

test("un envoi ne dépasse pas la limite, mais avance toujours", () => {
  const items = [{ size: 50 }, { size: 30 }, { size: 40 }];
  assert.equal(takeBatch(items, 100).length, 2);
  assert.equal(takeBatch(items, 10).length, 1);
  assert.equal(takeBatch(items, 1000).length, 3);
});
