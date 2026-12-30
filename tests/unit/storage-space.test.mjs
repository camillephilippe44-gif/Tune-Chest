/** Écran Stockage : liste, tri et tailles (src/js/features/storage-space/files.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  arrangeFiles,
  BIGGEST,
  listFiles,
  OLDEST,
  sumSizes,
  VIDEO,
} from "../../src/js/features/storage-space/files.js";
import { formatMegabytes } from "../../src/js/shared/media-format.js";

const files = listFiles(
  [
    { id: "a", name: "Session", blob: { size: 50 }, bak: { blob: { size: 30 } }, t: 3, dur: 9 },
    { id: "b", name: "Air", blob: { size: 10 }, t: 1, att: ["t:1"] },
  ],
  [{ id: "c", name: "Cours", sz: 70, t: 2, ls: "l1" }],
);
const ids = (list) => list.map(({ id }) => id).join("");

test("sons et vidéos se rangent ensemble, copie d'avant une coupe comprise", () => {
  assert.equal(ids(arrangeFiles(files, { kind: "", order: BIGGEST })), "acb");
  assert.equal(ids(arrangeFiles(files, { kind: "", order: OLDEST })), "bca");
  assert.equal(ids(arrangeFiles(files, { kind: VIDEO, order: BIGGEST })), "c");
  assert.equal(sumSizes(files), 160);
});

test("un fichier relié à un morceau ou à un cours est signalé", () => {
  assert.deepEqual(
    files.map(({ isAttached }) => isAttached),
    [false, true, true],
  );
});

test("les grandes tailles s'écrivent en Go", () => {
  assert.equal(formatMegabytes(5.2 * 1048576), "5.2 Mo");
  assert.equal(formatMegabytes(1.5 * 1024 ** 3), "1.5 Go");
});
