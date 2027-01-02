/** Répertoires Céilí des groupes. Morceaux et musiciens inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import {
  addToRepertoire,
  createRepertoire,
  findRepertoire,
  getRepertoireTunes,
  listNewTunes,
  listRepertoires,
  listTunesFor,
  removeFromRepertoire,
} from "../../src/js/features/ceilidh/model/group-repertoires.js";
import { listPrograms } from "../../src/js/features/ceilidh/model/programs.js";
import { KNOWN_SETS } from "../../src/js/features/ceilidh/model/known-sets.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import { findGroupTune } from "../../src/js/shared/ceilidh-groups.js";

const write = (id, title, rhythm = "reel", changes = {}) => ({
  id,
  title,
  rhythm,
  key: "G",
  bars: 32,
  parts: 2,
  abc: `X:1\nT:${title}\nR:${rhythm}\nK:G\nGABc|`,
  kl: true,
  ...changes,
});
const mine = write("1", "Vent du soir");

function prepare() {
  const catalogue = getCatalogue();
  catalogue.tunes = [mine, write("2", "Pont de bois", "jig")];
  catalogue.ktunes = [];
  catalogue.kreps = [];
  catalogue.bands = [{ name: "Les Mouettes", sh: { id: "d1" } }];
  catalogue.kelly = [{ id: 9, name: "Bal", gr: "Ana, Bob", sets: [] }];
  app.sharedDocuments = { copyTune: ({ kl, notes, ...tune }) => ({ ...tune }) };
  app.listBands = () => catalogue.bands;
  app.listCeilidhPrograms = listPrograms;
  return catalogue;
}

test("un répertoire par groupe ; regarder n'en crée pas", () => {
  const catalogue = prepare();
  assert.deepEqual(
    listRepertoires().map(({ key, isBand }) => [key, isBand]),
    [
      ["b:d1", true],
      ["n:Ana, Bob", false],
    ],
  );
  assert.equal(catalogue.kreps.length, 0);
});

test("chacun ajoute, sans doublon ; on sait qui joue quoi", () => {
  const catalogue = prepare();
  assert.equal(addToRepertoire(findRepertoire("b:d1"), [mine], "ana").count, 1);
  const same = write("77", "Vent du soir");
  assert.equal(listNewTunes(findRepertoire("b:d1"), [same], "bob").length, 1);
  assert.equal(addToRepertoire(findRepertoire("b:d1"), [same], "bob").count, 1);
  assert.equal(addToRepertoire(findRepertoire("b:d1"), [same], "bob").count, 0);
  assert.deepEqual(
    catalogue.bands[0].krt.map(({ id, w }) => [id, w]),
    [["1", ["ana", "bob"]]],
  );
});

test("même titre, autre rythme : un autre air ; même identifiant, autre morceau : il en change", () => {
  prepare();
  const jig = write("50", "Vent du soir", "jig");
  const clash = write("1", "Roue du moulin");
  addToRepertoire(findRepertoire("b:d1"), [mine, jig, clash], "ana");
  const tunes = getRepertoireTunes(findRepertoire("b:d1"));
  assert.equal(tunes.length, 3);
  assert.equal(new Set(tunes.map(({ id }) => id)).size, 3);
  assert.equal(findGroupTune("50").rhythm, "jig");
});

test("groupe seulement céilí : sa clé reste bonne une fois le répertoire créé", () => {
  const catalogue = prepare();
  const { key } = addToRepertoire(findRepertoire("n:Ana, Bob"), [mine], "ana");
  assert.equal(findRepertoire("n:Ana, Bob").key, key);
  assert.equal(createRepertoire("ana, bob"), key);
  assert.equal(catalogue.kreps.length, 1);
  removeFromRepertoire(findRepertoire(key), mine);
  assert.equal(getRepertoireTunes(findRepertoire(key)).length, 0);
});

test("les figures se remplissent avec le répertoire du groupe", () => {
  const catalogue = prepare();
  const [program] = catalogue.kelly;
  const figure = { r: "reel", bars: 64, items: [] };
  const titles = (options) => listTunesFor(figure, program, options).map(({ title }) => title);
  assert.deepEqual(titles({}), ["Vent du soir"]);
  addToRepertoire(findRepertoire("n:Ana, Bob"), [write("60", "Trois pas")], "bob");
  assert.deepEqual(titles({}), ["Trois pas"]);
  assert.deepEqual(titles({ includesOthers: true }), ["Trois pas", "Vent du soir"]);
  assert.deepEqual(titles({ isSearch: true }), ["Trois pas", "Vent du soir"]);
});

test("un répertoire reçu parmi les programmes est rangé à part", () => {
  const catalogue = prepare();
  catalogue.kelly.push({ id: 10, name: "Reçu", rep: 1, sets: [], tunes: [mine] });
  assert.deepEqual(
    listPrograms().map(({ name }) => name),
    ["Bal"],
  );
  assert.equal(catalogue.kreps[0].name, "Reçu");
});

test("sets connus : noms uniques, toutes les figures lues", () => {
  const names = KNOWN_SETS.map(({ name }) => name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.length > 170);
  const corofin = KNOWN_SETS.find(({ name }) => name === "Corofin Plain");
  assert.deepEqual(corofin.figures[1], { rhythm: "jig", bars: 104 });
  assert.equal(corofin.figures.length, 6);
});
