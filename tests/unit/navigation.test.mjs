import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findSpace,
  findSubTabs,
  findTabName,
  findTitle,
  findLearningPart,
  listMenu,
  getMarkedSubTab,
  listInnerTabs,
  listShortcuts,
  listSubTabs,
} from "../../src/js/features/navigation/tabs.js";
import { listBar } from "../../src/js/features/navigation/bars.js";

const ids = (tabs) => tabs.map(([id]) => id);
const bar = (options) =>
  listBar({ space: "s", isTester: false, tab: "cat", isMenuOpen: false, ...options });
const selected = (options) => bar(options).find(({ isSelected }) => isSelected)?.id;

test("chaque onglet appartient à un espace, ou à tous", () => {
  assert.equal(findSpace("bda", "s"), "b");
  assert.equal(findSpace("crs", "s"), "e");
  assert.equal(findSpace("cat", "b"), null);
  assert.equal(findSpace("songs", "s"), "s");
  assert.equal(findSpace("songs", "e"), "b");
});

test("sous-onglets : une session ouverte reste dans « Sessions / concerts »", () => {
  assert.equal(findSubTabs("met", "s"), "tools");
  assert.equal(findSubTabs("dic", "s"), null);
  assert.equal(findSubTabs("dic", "b"), null);
  assert.equal(findSubTabs("dic", "e"), "media");
  assert.equal(findSubTabs("ses"), "comm");
  assert.equal(findSubTabs("rec"), "add");
  assert.equal(findSubTabs("cat"), null);
});

test("ni Aléatoire ni sessions hors de l'espace Session", () => {
  assert.deepEqual(ids(listSubTabs("tools", "s")), ["tun", "met", "rnd"]);
  assert.deepEqual(ids(listSubTabs("tools", "b")), ["tun", "met"]);
  assert.deepEqual(ids(listSubTabs("comm", "e")), ["mus", "inb"]);
});

test("espace Groupe : ordre des boutons, Live pour tous, Céilí pour les testeurs", () => {
  const bandTabs = (isTester) => ids(listMenu("b", isTester)[0].tabs);
  assert.ok(bandTabs(true).includes("kelly"));
  assert.ok(!bandTabs(false).includes("kelly"));
  assert.ok(bandTabs(false).includes("notepad"));
  assert.ok(bandTabs(false).includes("bdt"));
  assert.ok(!bandTabs(false).includes("setlist"));
  assert.deepEqual(
    bar({ space: "b" }).map(({ id }) => id),
    ["bdr", "bds", "live", "work", "organise", "tools", "more"],
  );
  assert.deepEqual(
    bar({ space: "b", isTester: true })[1].tabs.map(({ id }) => id),
    ["bds", "kelly"],
  );
});

test("espace Session : Reconnaître, accordeur et aléatoire dans « Outils »", () => {
  assert.deepEqual(
    bar({}).map(({ id }) => id),
    ["cat", "sets", "songs", "add", "dic", "tools", "more"],
  );
  const listTools = (space) => bar({ space }).find(({ id }) => id === "tools").tabs;
  assert.deepEqual(
    listTools("s").map(({ id }) => id),
    ["rec", "apr", "tun", "rnd"],
  );
  assert.deepEqual(
    listTools("b").map(({ id }) => id),
    ["dic", "tun", "met", "notepad"],
  );
  assert.deepEqual(ids(listShortcuts("s")), ["apr", "tun", "rnd"]);
  assert.deepEqual(ids(listShortcuts("b")), ["bdp", "apr"]);
  assert.ok(!ids(listMenu("b", true)[0].tabs).includes("bdp"));
  const tools = listMenu("s", false).find(({ title }) => title === "Outils de session");
  assert.deepEqual(ids(tools.tabs), ["dic", "met"]);
});

test("un seul bouton de la barre est marqué", () => {
  assert.equal(selected({ tab: "cat" }), "cat");
  assert.equal(selected({ tab: "met" }), "tools");
  assert.equal(selected({ tab: "rec" }), "tools");
  assert.equal(selected({ tab: "add" }), "add");
  assert.equal(selected({ tab: "dic" }), "dic");
  assert.equal(selected({ tab: "songs" }), "songs");
  for (const tab of ["learn", "learnsets", "learnsongs"]) {
    assert.equal(selected({ tab }), "tools");
    assert.equal(selected({ space: "b", tab }), "work");
  }
  assert.equal(selected({ tab: "mus" }), undefined);
  assert.equal(selected({ space: "b", tab: "mus" }), undefined);
  assert.equal(selected({ space: "e", tab: "mus" }), "comm");
  assert.equal(selected({ space: "b", tab: "bdm" }), "organise");
  assert.equal(selected({ tab: "newset" }), "add");
  assert.equal(selected({ tab: "grid" }), "more");
  assert.equal(selected({ tab: "cat", isMenuOpen: true }), "more");
  assert.equal(selected({ space: "b", tab: "setlist" }), "bds");
  assert.equal(selected({ space: "b", tab: "met" }), "tools");
  assert.equal(selected({ space: "b", tab: "dic" }), "tools");
  assert.equal(selected({ space: "b", tab: "bds" }), "bds");
  assert.equal(selected({ space: "b", tab: "bds", isTester: true }), "setlists");
  assert.equal(selected({ space: "b", tab: "kelly", isTester: true }), "setlists");
  assert.equal(selected({ space: "b", tab: "bdt" }), "organise");
  assert.equal(selected({ space: "b", tab: "bdp" }), "work");
});

test("Teach, côté élève : ses devoirs dans la barre, et ses propres noms", () => {
  const options = { space: "e", isLearner: true };
  assert.deepEqual(
    bar(options).map(({ id }) => id),
    ["crs", "crl", "crh", "dic", "crq", "cat", "more"],
  );
  assert.equal(selected({ ...options, tab: "crh" }), "crh");
  assert.equal(findTabName("crs", true), "🎻 Mes profs");
  assert.equal(findTabName("crs"), "🎓 Élèves");
  assert.deepEqual(ids(listMenu("e", false, true)[0].tabs), ["crs", "crl", "crh", "vid", "crq"]);
  assert.ok(!ids(listMenu("e", false)[0].tabs).includes("crh"));
});

test("Apprendre : quatre onglets dans ReelMate et Band ; audio et vidéo côte à côte dans Teach", () => {
  assert.deepEqual(ids(listSubTabs("practice", "s")), ["apr", "learn", "aud", "vid"]);
  assert.deepEqual(ids(listSubTabs("practice", "b")), ["apr", "learn", "aud", "vid"]);
  assert.deepEqual(ids(listSubTabs("media", "e")), ["dic", "vid"]);
  assert.deepEqual(ids(listSubTabs("practice", "e")), ["apr", "learn"]);
  assert.equal(findTitle("apr", "e"), "🎯 Apprendre");
  assert.equal(selected({ tab: "aud" }), "tools");
  assert.equal(selected({ tab: "rev" }), "tools");
  assert.equal(selected({ space: "e", tab: "dic" }), "dic");
});

test("vidéos : dans Apprendre, et avec le dictaphone de Teach", () => {
  assert.equal(findSpace("vid", "e"), "e");
  assert.equal(findSpace("vid", "s"), null);
  assert.equal(findSpace("vid", "b"), null);
  assert.equal(selected({ tab: "vid" }), "tools");
  assert.equal(selected({ space: "b", tab: "vid" }), "work");
  assert.equal(selected({ space: "e", tab: "vid" }), "dic");
  assert.equal(findTitle("vid", "s"), "🎯 Apprendre");
  assert.equal(findTitle("vid", "e"), "");
});

test("titres : vides pour les écrans qui ont le leur", () => {
  assert.equal(findTitle("cat"), "🎶 Mes morceaux");
  assert.equal(findTitle("sets"), "📑 Mes suites");
  assert.equal(findTitle("learnsongs"), "🎯 Apprendre");
  assert.equal(findTitle("dic", "s"), "🔴 Dictaphone");
  assert.equal(findTitle("met"), "");
  assert.equal(findTitle("bda"), "");
  assert.equal(findTabName("bda"), "📅 Agenda");
  assert.equal(findTabName("inconnu"), undefined);
});

test("« À apprendre » : rangé dans Apprendre, ouvert depuis chaque liste", () => {
  assert.equal(findLearningPart("cat"), "learn");
  assert.equal(findLearningPart("sets"), "learnsets");
  assert.equal(findLearningPart("songs"), "learnsongs");
  assert.equal(findLearningPart("grid"), undefined);
  assert.deepEqual(ids(listInnerTabs("learnsets")), ["learn", "learnsets", "learnsongs"]);
  assert.deepEqual(listInnerTabs("aud"), []);
  assert.equal(getMarkedSubTab("learnsongs"), "learn");
  const repertoire = listMenu("s", false).find(({ title }) => title === "Mon répertoire");
  assert.ok(!ids(repertoire.tabs).some((id) => ["learn", "rev"].includes(id)));
});

/** Historique du navigateur, réduit à ce dont l'appli se sert. */
function createHistory() {
  const states = [null];
  const history = {
    onBack: null,
    get state() {
      return states.at(-1);
    },
    pushState: (state) => states.push(state),
    back() {
      states.pop();
      history.onBack(history.state);
    },
  };
  return history;
}

test("retour : on revient sur ses pas, un endroit à la fois", async () => {
  const { createTrail } = await import("../../src/js/features/navigation/trail.js");
  const history = createHistory();
  const shown = [];
  const trail = createTrail({ history, restore: (place) => shown.push(place) });
  history.onBack = trail.follow;
  trail.remember("Donald Blue");
  trail.remember("Tam Lin");
  assert.equal(trail.getLast(), "Tam Lin");
  trail.goBack();
  assert.equal(trail.getLast(), "Donald Blue");
  history.back();
  assert.deepEqual(shown, ["Tam Lin", "Donald Blue"]);
  assert.equal(trail.getLast(), undefined);
  trail.goBack();
  assert.equal(shown.length, 2);
});

test("retour : fermer une fenêtre ne fait pas perdre l'endroit", async () => {
  const { createTrail } = await import("../../src/js/features/navigation/trail.js");
  const history = createHistory();
  const shown = [];
  const trail = createTrail({ history, restore: (place) => shown.push(place) });
  history.onBack = () => trail.keepPlace();
  trail.remember("Mes morceaux");
  history.back();
  history.onBack = trail.follow;
  trail.goBack();
  assert.deepEqual(shown, ["Mes morceaux"]);
});
