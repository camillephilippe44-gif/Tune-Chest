/** « Je connais ? » dans un programme de céilí. Morceaux et musiciens inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import { keepKnown } from "../../src/js/features/ceilidh/known/keep-known.js";
import {
  adoptAnswers,
  getOwnAnswer,
  KNOWN,
  LEARNING,
  listKnowledge,
  listOtherAnswers,
  listUnknownKeys,
  setOwnAnswer,
  UNKNOWN,
} from "../../src/js/features/ceilidh/model/knowledge.js";
import {
  listTunesFor,
  splitRepertoire,
  listRepertoires,
} from "../../src/js/features/ceilidh/model/group-repertoires.js";
import { listPrograms } from "../../src/js/features/ceilidh/model/programs.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";
import { mergeChanges } from "../../src/js/shared/merge.js";

const write = (id, title, rhythm = "reel") => ({
  id,
  title,
  rhythm,
  key: "G",
  bars: 32,
  abc: `X:1\nT:${title}\nR:${rhythm}\nK:G\nGABc|`,
});

function prepare() {
  const catalogue = getCatalogue();
  catalogue.tunes = [write("1", "Vent du soir"), write("2", "Pont de bois", "jig")];
  catalogue.ktunes = [];
  catalogue.kreps = [];
  catalogue.bands = [
    { name: "Les Mouettes", krt: [write("1", "Vent du soir"), write("3", "Gué")] },
  ];
  const reel = {
    r: "reel",
    bars: 96,
    items: [
      { id: "1", k: 3 },
      { t: "Sans partition", k: 1 },
    ],
  };
  const jig = { r: "jig", bars: 64, items: [{ id: "2", k: 2 }] };
  const again = { r: "reel", bars: 32, items: [{ id: "1", k: 1 }] };
  const program = {
    id: 1,
    name: "Bal",
    gr: "Les Mouettes",
    sets: [{ uid: "a", name: "S", figs: [reel, jig, again] }],
  };
  catalogue.kelly = [program];
  const everyTune = [...catalogue.tunes, ...catalogue.bands[0].krt];
  app.findTune = (id) => everyTune.find((tune) => tune.id === String(id));
  app.listBands = () => catalogue.bands;
  app.listCeilidhPrograms = listPrograms;
  return program;
}

test("chaque morceau une seule fois, rythme par rythme", () => {
  const groups = listKnowledge(prepare());
  assert.deepEqual(
    groups.map(({ rhythm, lines }) => [rhythm, lines.map(({ tune }) => tune.title)]),
    [
      ["reel", ["Vent du soir", "Sans partition"]],
      ["jig", ["Pont de bois"]],
    ],
  );
  assert.equal(groups[0].lines[0].number, 1);
});

test("chacun a ses réponses, et voit celles des autres", () => {
  const program = prepare();
  setOwnAnswer(program, "1", "ana", KNOWN);
  setOwnAnswer(program, "1", "bob", LEARNING);
  setOwnAnswer(program, "1", "zoe", UNKNOWN);
  assert.equal(getOwnAnswer(program, "1", "bob"), LEARNING);
  assert.deepEqual(listOtherAnswers(program, "1", "ana"), { 0: ["zoe"], 1: [], 2: ["bob"] });
  setOwnAnswer(program, "1", "zoe", undefined);
  assert.equal(getOwnAnswer(program, "1", "zoe"), undefined);
});

test("deux musiciens qui répondent en même temps gardent leurs réponses", () => {
  const base = prepare();
  const [ana, bob] = [structuredClone(base), structuredClone(base)];
  setOwnAnswer(ana, "1", "ana", KNOWN);
  setOwnAnswer(bob, "1", "bob", UNKNOWN);
  assert.deepEqual(mergeChanges(base, ana, bob).kn, { 1: { ana: KNOWN, bob: UNKNOWN } });
});

test("les réponses déjà données ailleurs sont reprises, sans changer celles d'ici", () => {
  const program = prepare();
  setOwnAnswer(program, "2", "ana", UNKNOWN);
  const older = { kn: { 1: { ana: UNKNOWN }, 2: { ana: KNOWN } } };
  const newer = { kn: { 1: { ana: KNOWN, bob: UNKNOWN } } };
  adoptAnswers(program, [older, newer], ["1", "2", "3"], "ana");
  assert.deepEqual(program.kn, { 1: { ana: KNOWN }, 2: { ana: UNKNOWN } });
});

test("un morceau que quelqu'un ne connaît pas sort du répertoire du groupe, puis revient", () => {
  const program = prepare();
  const read = () => {
    const [group] = listRepertoires();
    const { usable, setAside } = splitRepertoire(group);
    return [usable, setAside].map((tunes) => tunes.map(({ id }) => id));
  };
  assert.deepEqual(read(), [["1", "3"], []]);
  setOwnAnswer(program, "1", "bob", UNKNOWN);
  assert.deepEqual(read(), [["3"], ["1"]]);
  const proposed = listTunesFor({ r: "reel" }, program, { includesOthers: false });
  assert.deepEqual(
    proposed.map(({ id }) => id),
    ["3"],
  );
  setOwnAnswer(program, "1", "bob", LEARNING);
  assert.deepEqual(read(), [["1", "3"], []]);
});

test("la dernière réponse compte", () => {
  const programs = [{ kn: { 1: { bob: UNKNOWN } } }, { kn: { 1: { bob: KNOWN } } }];
  assert.deepEqual(listUnknownKeys(programs), []);
  assert.deepEqual(listUnknownKeys(programs.reverse()), ["1"]);
});

test("« Connu » range le morceau dans Mes morceaux, jouable en céilí, et s'annule", () => {
  const data = getCatalogue();
  const score = "X:1\nK:G\nGABc|";
  const shared = { ...write("p1", "Vent du port"), abc: score };
  const line = { item: { id: "p1" } };
  const findTune = app.findTune;
  app.findTune = (id) => (String(id) === "p1" ? shared : undefined);
  app.deviceSync = { declareDeletions() {} };
  app.grids = { ...app.grids, readGridFromScore: () => null };
  data.ktunes = [];
  data.tunes = [];

  const remove = keepKnown(line);
  assert.equal(data.tunes.length, 1);
  assert.equal(data.tunes[0].kl, true);
  assert.equal(typeof data.tunes[0].src, "string");
  assert.notEqual(data.tunes[0].id, "p1");
  assert.equal(keepKnown(line), null);
  remove();
  assert.equal(data.tunes.length, 0);

  data.tunes = [{ ...write(7, "Vent du port"), abc: score }];
  const unmark = keepKnown(line);
  assert.equal(data.tunes.length, 1);
  assert.equal(data.tunes[0].kl, true);
  unmark();
  assert.equal(data.tunes[0].kl, false);
  assert.equal(keepKnown({ item: { t: "Titre seul" } }), null);
  app.findTune = findTune;
});
