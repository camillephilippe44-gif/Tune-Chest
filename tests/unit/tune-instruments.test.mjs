/** Instruments d'un set, morceau par morceau (band/repertoire/tune-instruments.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  changeSetTunes,
  chooseInstrument,
  chooseSongInstrument,
  countPlayers,
  namePlayer,
  readTuneInstruments,
} from "../../src/js/features/band/repertoire/tune-instruments.js";
import { hasSeveralInstruments } from "../../src/js/shared/instruments/instruments.js";

const createSet = (count, ins) => ({
  it: Array.from({ length: count }, (_, index) => ({ id: `t${index}` })),
  ...(ins && { ins }),
});

test("les instruments déjà écrits sur le set se retrouvent sur ses morceaux", () => {
  assert.deepEqual(readTuneInstruments(createSet(2, "G-M/G")), [
    ["G", "G"],
    ["M", "G"],
  ]);
  assert.deepEqual(readTuneInstruments(createSet(3, "G-M")), [["G"], [""], ["M"]]);
  assert.deepEqual(readTuneInstruments(createSet(1, "G-M")), [["G-M"]]);
  assert.deepEqual(readTuneInstruments(createSet(2, "flûte, guitare")), [[], []]);
});

test("les pastilles du set se déduisent des morceaux", () => {
  const set = createSet(3, "M / G");
  chooseInstrument(set, { tune: 2, position: 0 }, "G");
  assert.equal(set.ins, "M-G / G");
  assert.equal(set.it[2].ins, "G / G");
  chooseInstrument(set, { tune: 2, position: 0 }, "M");
  assert.equal(set.ins, "M / G");
});

test("le premier choix d'un musicien vaut pour tout le set", () => {
  const set = createSet(2);
  chooseInstrument(set, { tune: 1, position: 1 }, "G");
  assert.equal(set.ins, undefined);
  assert.deepEqual(
    set.it.map(({ ins }) => ins),
    ["? / G", "? / G"],
  );
  chooseInstrument(set, { tune: 0, position: 0 }, "B");
  assert.equal(set.ins, "B / G");
});

test("déplacer, retirer ou ajouter un morceau garde les instruments", () => {
  const set = createSet(2, "G-M / G");
  changeSetTunes(set, () => set.it.reverse());
  assert.equal(set.ins, "M-G / G");
  changeSetTunes(set, () => set.it.push({ id: "new" }));
  assert.equal(set.it[2].ins, "? / G");
  changeSetTunes(set, () => set.it.splice(0, 1));
  assert.equal(set.ins, "G / G");
});

test("un résumé changé par une appli plus ancienne l'emporte", () => {
  const set = createSet(2, "M / G");
  chooseInstrument(set, { tune: 0, position: 0 }, "G");
  set.ins = "B/G";
  assert.deepEqual(readTuneInstruments(set)[0], ["B", "G"]);
});

test("les prénoms des musiciens : un prénom déjà pris change de place", () => {
  const band = { zs: [createSet(2, "M / G")] };
  assert.equal(countPlayers(band), 2);
  namePlayer(band, 0, "Tom");
  namePlayer(band, 1, "Cam");
  namePlayer(band, 0, "Cam");
  assert.deepEqual(band.pla, { 0: "Cam", 1: "Tom" });
});

test("pastilles utiles seulement si quelqu'un joue de plusieurs instruments", () => {
  assert.equal(hasSeveralInstruments(["M/G", "", "M / G"]), false);
  assert.equal(hasSeveralInstruments(["M/G", "M/B"]), true);
  assert.equal(hasSeveralInstruments(["G-M/G"]), true);
});

test("une chanson a un instrument par musicien, sans toucher aux autres", () => {
  const song = { id: "c1" };
  chooseSongInstrument(song, 1, "G");
  assert.equal(song.ins, "? / G");
  chooseSongInstrument(song, 0, "M");
  assert.equal(song.ins, "M / G");
  assert.equal(countPlayers({ zs: [], songs: [song] }), 2);
  chooseSongInstrument(song, 1, "");
  chooseSongInstrument(song, 0, "");
  assert.equal("ins" in song, false);
});
