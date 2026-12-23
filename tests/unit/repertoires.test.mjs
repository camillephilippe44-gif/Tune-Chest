/** Répertoires : contenu, changement de nom, suppression (src/js/features/repertoires/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  NONE,
  countContent,
  findSets,
  findTunes,
  replaceName,
} from "../../src/js/features/repertoires/model.js";

const createData = () => ({
  ctx: ["Bal"],
  sets: [{ name: "Reels", ctx: ["Bal", "Session"] }, { name: "Jigs" }],
  tunes: [
    { title: "Kesh", ctx: ["Bal"] },
    { title: "Banshee", ctx: ["Bal"] },
    { title: "Drowsy", ctx: ["Bal"], learn: true },
    { title: "Libre" },
  ],
});

test("les morceaux sont rangés par titre, sans ceux à apprendre", () => {
  const { tunes } = createData();
  assert.deepEqual(
    findTunes("Bal", tunes).map(({ title }) => title),
    ["Banshee", "Kesh"],
  );
  assert.deepEqual(findTunes(NONE, tunes), []);
});

test("les suites gardent leur place dans le catalogue", () => {
  const { sets } = createData();
  assert.deepEqual(findSets("Session", sets), [{ set: sets[0], index: 0 }]);
  assert.deepEqual(findSets(NONE, sets), [{ set: sets[1], index: 1 }]);
  assert.deepEqual(countContent("Bal", createData()), { sets: 1, tunes: 3 });
});

test("un nouveau nom est écrit partout ; un nom vide retire le répertoire", () => {
  const data = createData();
  replaceName(data, ["Bal", "Session"], "Bal", "Grand bal");
  assert.deepEqual(data.ctx, ["Grand bal", "Session"]);
  assert.deepEqual(data.sets[0].ctx, ["Grand bal", "Session"]);
  assert.equal("ctx" in data.sets[1], false);
  replaceName(data, data.ctx, "Grand bal", "");
  assert.deepEqual(data.ctx, ["Session"]);
  assert.deepEqual(data.tunes[0].ctx, []);
});
