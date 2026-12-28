/** Import de morceaux et de suites reçus (src/js/features/import/). */
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { provide } from "../../src/js/bridges/registry.js";
import { describeImport } from "../../src/js/features/import/report.js";
import { importSets } from "../../src/js/features/import/sets.js";
import { findConflicts, findNewTunes, importTunes } from "../../src/js/features/import/tunes.js";
import { getProgress } from "../../src/js/shared/learning-progress.js";
import { keepTunesOfSetsToLearn, moveToOwnSets } from "../../src/js/shared/sets-to-learn.js";
import { getCatalogue, replaceCatalogue } from "../../src/js/services/catalogue.js";

const catalogue = getCatalogue();

// Ce que les autres écrans prêtent, en version simple.
provide({
  listGrids: (tune) => [tune.grid, ...(tune.galt || [])].filter((grid) => grid?.m),
  getGridKey: (grid) => JSON.stringify(grid.m),
  setGrids: (tune, [grid, ...others]) => Object.assign(tune, { grid, galt: others }),
  guessSetCategory: () => "reel",
  ensureUid: (set) => (set.uid ||= "u-moi"),
  addTuneContexts: () => {},
});

const tune = (id, title, abc, extra = {}) => ({ id, title, key: "D", abc, ...extra });
const receive = (...tunes) => ({ tunes, from: "Ana" });

beforeEach(() => {
  replaceCatalogue({ tunes: [tune(1, "Kesh", "ABc", { ctx: [] })], sets: [], ctx: [] });
});

function run(received, choices = {}) {
  return importTunes(received, findConflicts(received), choices);
}

test("un nouveau morceau est ajouté, signé par l'expéditeur", () => {
  const { counts, tuneIds } = run(receive(tune("x", "Banshee", "GAB", { ctx: ["Pub"] })));
  assert.equal(counts.added, 1);
  assert.equal(catalogue.tunes[1].from, "Ana");
  assert.equal(tuneIds.x, catalogue.tunes[1].id);
  assert.deepEqual(catalogue.ctx, ["Pub"]);
});

test("un morceau identique n'est pas ajouté, mais complète ce qui manque", () => {
  const { counts } = run(receive(tune("x", "kesh", "A B c", { comp: "Trad", grid: { m: ["D"] } })));
  assert.equal(catalogue.tunes.length, 1);
  assert.equal(counts.updated, 1);
  assert.equal(catalogue.tunes[0].comp, "Trad");
  assert.deepEqual(catalogue.tunes[0].grid, { m: ["D"], from: "Ana" });
});

test("même titre, autre partition : rien n'est touché sans un choix", () => {
  const received = receive(tune("x", "Kesh", "GGG"));
  assert.deepEqual(
    findConflicts(received).map(({ index, kind }) => ({ index, kind })),
    [{ index: 0, kind: "version" }],
  );
  assert.equal(run(received).counts.alreadyThere, 1);
  assert.equal(catalogue.tunes[0].abc, "ABc");
});

test("chaque choix fait ce qu'il annonce", () => {
  const received = receive(tune("x", "Kesh", "GGG", { bars: 16 }));
  assert.equal(run(received, { 0: "alt" }).counts.versions, 1);
  assert.equal(run(received, { 0: "both" }).counts.added, 1);
  assert.equal(catalogue.tunes.length, 2);
  catalogue.tunes.pop();
  assert.equal(run(received, { 0: "replace" }).counts.updated, 1);
  assert.equal(catalogue.tunes[0].abc, "GGG");
  assert.equal(catalogue.tunes[0].bars, 16);
});

test("une autre grille sur la même partition demande un choix", () => {
  catalogue.tunes[0].grid = { m: ["D"] };
  const received = receive(tune("x", "Kesh", "ABc", { grid: { m: ["G"] } }));
  assert.equal(findConflicts(received)[0].kind, "grid");
  run(received, { 0: "alt" });
  assert.deepEqual(catalogue.tunes[0].galt, [{ m: ["G"], from: "Ana" }]);
});

test("une suite retrouve ses morceaux, et n'est ajoutée qu'une fois", () => {
  const received = { sets: [{ uid: "u1", name: "Soir", ids: ["a", "b"], tr: { a: "vite" } }] };
  const tuneIds = { a: 1, b: 2 };
  assert.deepEqual(importSets(received, tuneIds), { addedCount: 1, setIds: { u1: "u-moi" } });
  assert.deepEqual(catalogue.sets[0].ids, ["1", "2"]);
  assert.deepEqual(catalogue.sets[0].tr, { 1: "vite" });
  assert.equal(importSets(received, tuneIds).addedCount, 0);
});

test("le message ne cite que ce qui a changé", () => {
  assert.equal(
    describeImport({ added: 0, sets: 0, songs: 4 }),
    "4 chanson(s) ajoutée(s) dans Mes chansons.",
  );
  assert.equal(describeImport({ added: 2, sets: 0 }), "2 ajouté(s), 0 suite(s) importée(s).");
  assert.equal(
    describeImport({ added: 0, versions: 1, sets: 1, songs: 3 }),
    "0 ajouté(s), 1 version(s) alternative(s) ajoutée(s), 1 suite(s) importée(s), 3 chanson(s).",
  );
});

test("import en brouillon et répertoires : les nouveautés seulement, rien ne bouge chez moi", () => {
  const received = {
    ...receive(tune("a", "Kesh", "GGG"), tune("b", "Banshee", "GAB")),
    sets: [{ name: "Deux airs", ids: ["a", "b"] }],
    isDraft: true,
    contexts: ["Pub"],
  };
  const { tuneIds } = run(received);
  assert.equal(importSets(received, tuneIds).addedCount, 1);
  const [mine, added] = catalogue.tunes;
  assert.deepEqual([mine.draft, added.draft], [undefined, 1]);
  assert.equal(mine.abc, "ABc");
  const [set] = catalogue.sets;
  assert.deepEqual([set.draft, set.ctx], [1, ["Pub"]]);
  assert.deepEqual(set.ids, [String(mine.id), String(added.id)]);
});

test("morceaux que je n'ai pas : ceux choisis vont dans « À apprendre »", () => {
  const received = receive(
    tune("a", "Kesh", "GGG"),
    tune("b", "Banshee", "GAB", { lvl: 3 }),
    tune("c", "Maids", "BAG"),
  );
  const conflicts = findConflicts(received);
  assert.deepEqual(
    findNewTunes(received, conflicts).map(({ index }) => index),
    [1, 2],
  );
  const { counts } = importTunes({ ...received, learning: { 1: true, 2: false } }, conflicts, {});
  assert.deepEqual([counts.added, counts.toLearn], [2, 1]);
  assert.deepEqual(
    catalogue.tunes.map(({ learn, lvl }) => [Boolean(learn), lvl || 0]),
    [
      [false, 0],
      [true, 0],
      [false, 0],
    ],
  );
});

test("suite mise dans « À apprendre » : ses nouveaux morceaux aussi, mais pas dans mes suites", () => {
  const received = {
    ...receive(tune("a", "Kesh", "ABc"), tune("b", "Banshee", "GAB", { wip: true, av: 3 })),
    sets: [{ name: "Deux airs", ids: ["a", "b"] }],
    isToLearn: true,
  };
  const { tuneIds, counts } = run(received);
  assert.equal(importSets(received, tuneIds).addedCount, 1);
  assert.equal(importSets(received, tuneIds).addedCount, 0);
  assert.equal(catalogue.sets.length, 0);
  const [known, added] = catalogue.tunes;
  assert.deepEqual([Boolean(known.learn), added.learn, counts.toLearn], [false, true, 1]);
  // L'avancement de l'autre musicien n'est pas le mien.
  assert.equal(getProgress(added), 0);
  const [set] = catalogue.lsets;
  assert.deepEqual([set.from, set.ids], ["Ana", [String(known.id), String(added.id)]]);
  assert.ok(set.uid);

  keepTunesOfSetsToLearn((id) => id !== String(known.id));
  assert.deepEqual(set.ids, [String(added.id)]);
  moveToOwnSets(set);
  assert.deepEqual([catalogue.sets, catalogue.lsets], [[set], []]);
});

test("une sauvegarde à moi garde mon avancement", () => {
  run({ tunes: [tune("b", "Banshee", "GAB", { learn: true, wip: true, av: 2 })] });
  assert.equal(getProgress(catalogue.tunes[1]), 2);
});
