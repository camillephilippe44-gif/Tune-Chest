/** Ajout de morceaux : liens collés, notes tapées, import de The Session (src/js/features/add/). */
import assert from "node:assert/strict";
import test from "node:test";
import { getSheetCsvUrl, parseTuneLinks } from "../../src/js/features/add/links.js";
import { toAbcNotes, typeNote } from "../../src/js/features/add/melody.js";
import {
  getTuneId,
  listSetTuneIds,
  listWantedTunes,
  toAbc,
} from "../../src/js/features/add/thesession-tunes.js";

test("les liens thesession.org sont lus une seule fois chacun, avec leur version", () => {
  const text =
    "https://thesession.org/tunes/27#setting12345\n" +
    "thesession.org/tunes/8, https://thesession.org/tunes/27";
  assert.deepEqual(parseTuneLinks(text), [
    { tuneId: "27", settingId: 12345 },
    { tuneId: "8", settingId: null },
  ]);
  assert.deepEqual(parseTuneLinks("rien ici"), []);
});

test("un tableau Google Sheets se lit au format CSV, sur la bonne feuille", () => {
  const address = "https://docs.google.com/spreadsheets/d/abc-1";
  const csv = `${address}/gviz/tq?tqx=out:csv&gid=`;
  assert.equal(getSheetCsvUrl(`${address}/edit?gid=42#gid=42`), `${csv}42`);
  assert.equal(getSheetCsvUrl(address), `${csv}0`);
  assert.equal(getSheetCsvUrl("thesession.org/tunes/27"), null);
});

test("les notes tapées s'écrivent en ABC, avec leurs dièses et bémols", () => {
  assert.equal(toAbcNotes("D F# A").replace(/\s+/g, " "), "D ^F A");
  assert.equal(toAbcNotes("Bb"), "_B");
  assert.equal(toAbcNotes(null), "");
});

test("le petit clavier ajoute, altère et efface une note", () => {
  assert.equal(typeNote("", "D"), "D");
  assert.equal(typeNote("D", "F"), "D F");
  assert.equal(typeNote("D F", "#"), "D F#");
  assert.equal(typeNote("", "#"), "");
  assert.equal(typeNote("D F#", "⌫"), "D");
  assert.equal(typeNote("D", "⌫"), "");
});

const cooleys = {
  settings: [
    { url: "https://thesession.org/tunes/1#setting1", name: "Cooley's" },
    { url: "https://thesession.org/tunes/2#setting9", name: "The Wise Maid" },
  ],
};

test("les morceaux du carnet et des suites sont réunis sans doublon", () => {
  const wanted = listWantedTunes([{ id: 1, name: "Cooley's" }], [cooleys]);
  assert.deepEqual(
    [...wanted],
    [
      ["1", "Cooley's"],
      ["2", "The Wise Maid"],
    ],
  );
  assert.equal(getTuneId(undefined), "");
});

test("une suite importée garde l'ordre et saute les morceaux introuvables", () => {
  assert.deepEqual(listSetTuneIds(cooleys, new Map([["2", "b"]])), ["b"]);
  assert.deepEqual(
    listSetTuneIds(
      cooleys,
      new Map([
        ["2", "b"],
        ["1", "a"],
      ]),
    ),
    ["a", "b"],
  );
});

test("un morceau de The Session devient une partition ABC", () => {
  const tune = { name: "Kesh", type: "Jig", settings: [{ key: "Gmajor", abc: "GAG\r\nBAB" }] };
  assert.equal(toAbc(tune), "X:1\nT:Kesh\nR:jig\nM:6/8\nL:1/8\nK:Gmajor\nGAG\nBAB");
  assert.equal(toAbc({ name: "Vide", settings: [] }), "");
});
