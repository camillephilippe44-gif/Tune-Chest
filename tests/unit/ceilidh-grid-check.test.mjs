/** « Grille à vérifier » dans un programme de céilí. Morceaux inventés. */
import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../../src/js/bridges/registry.js";
import {
  describeGridCheck,
  listGridChecks,
  recallGridCheck,
  setGridNote,
  toggleGridCheck,
} from "../../src/js/features/ceilidh/model/grid-check.js";
import { getCatalogue } from "../../src/js/services/catalogue.js";

const createProgram = (...items) => ({
  name: "Bal",
  sets: [{ name: "Set", figs: [{ r: "reel", bars: 64, items }] }],
});

test("le repère se met, s'explique et s'enlève", () => {
  const item = { t: "Vent", k: 2 };
  assert.equal(describeGridCheck(item), "");
  toggleGridCheck(item);
  assert.equal(describeGridCheck(item), "🎸 Grille à vérifier");
  setGridNote(item, "passe en La");
  assert.equal(describeGridCheck(item), "🎸 Grille à vérifier : passe en La");
  setGridNote(item, "");
  assert.equal(item.hv, 1);
  toggleGridCheck(item);
  assert.deepEqual(item, { t: "Vent", k: 2 });
});

test("les morceaux marqués sont listés une fois chacun", () => {
  const program = createProgram({ t: "Vent", hv: 1 }, { t: "Brise" }, { t: "Vent", hv: "La" });
  assert.deepEqual(
    listGridChecks(program).map(({ tune, number }) => [tune.title, number]),
    [["Vent", 1]],
  );
});

test("un morceau ajouté reprend le repère du dernier programme", () => {
  const findTune = app.findTune;
  app.findTune = (id) => ({ id, title: `Air ${id}`, rhythm: "reel" });
  getCatalogue().kelly = [
    createProgram({ id: "1", hv: "ancien" }, { id: "2", hv: 1 }),
    createProgram({ id: "1", hv: "passe en La" }, { id: "2" }),
  ];
  const [first, second] = [{ id: 1 }, { id: 2 }];
  recallGridCheck(first);
  recallGridCheck(second);
  assert.equal(first.hv, "passe en La");
  assert.equal(second.hv, undefined);
  app.findTune = findTune;
});
