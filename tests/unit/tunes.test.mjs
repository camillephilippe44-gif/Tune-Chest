/** Morceaux : titres, lecture d'un texte ABC, parties et mesures, mise à niveau, partage. */
import { createTuneId } from "../../src/js/core/tunes/tune-id.js";
import assert from "node:assert/strict";
import test from "node:test";
import { countPartsAndBars } from "../../src/js/core/tunes/measure-tune.js";
import { normalizeKey, readTunes } from "../../src/js/core/tunes/read-tunes.js";
import {
  cleanSetName,
  cleanTitle,
  matchesQuery,
  normalizeTitle,
} from "../../src/js/core/tunes/titles.js";
import { buildPublicCatalogue } from "../../src/js/features/public-catalogue/content.js";
import { upgradeCatalogue } from "../../src/js/services/upgrade-catalogue.js";

const BAR = "ABcd efge|";
const HEADER = "X:1\nT:The Kesh (jig)\nM:4/4\nL:1/8\n";
const noGrid = () => null;

test("un titre perd son article et son rythme entre parenthèses", () => {
  for (const title of ["The Kesh (jig)", "Kesh, The", " Kesh "]) {
    assert.equal(cleanTitle(title), "Kesh", title);
  }
  assert.equal(normalizeTitle("L’Été à Dún"), "leteadun");
});

test("la recherche accepte les mots dans n'importe quel ordre, sans accents", () => {
  assert.ok(matchesQuery("Out on the Ocean", "ocean out"));
  assert.ok(matchesQuery("Tà mo Chleamhnas", "ta mo"));
  assert.ok(!matchesQuery("Out on the Ocean", "ocean river"));
  assert.ok(!matchesQuery("Kesh", "the"));
});

test("parties et mesures : reprises déroulées, première et deuxième fins", () => {
  const count = (music) => countPartsAndBars(`${HEADER}K:D\n${music}`);
  assert.deepEqual(count(`|:${BAR.repeat(8)}:|\n${BAR.repeat(8)}|`), { parts: 2, bars: 24 });
  assert.deepEqual(count(`|:${BAR.repeat(3)}1 ${BAR.slice(0, -1)}:|2 ${BAR}|`), {
    parts: 1,
    bars: 8,
  });
});

test("un texte ABC donne une fiche par morceau", () => {
  const second = "X:2\nT:Banshee\nR:double jig\nC:James McMahon\nM:6/8\nK:G\nGAB|";
  const tunes = readTunes(`${HEADER}K:Edor\n${BAR}\n\n${second}`, () => ({ m: [["G"]] }));
  const [kesh, banshee] = tunes;
  assert.deepEqual([kesh.title, kesh.key, kesh.rhythm], ["Kesh", "E dor", "?"]);
  assert.deepEqual([banshee.rhythm, banshee.comp], ["jig", "James McMahon"]);
  assert.deepEqual(banshee.grid, { m: [["G"]] });
  assert.notEqual(kesh.id, banshee.id);
});

test("un reel de 16 mesures est un single reel ; sans R:, la mesure donne le rythme", () => {
  const read = (fields) => readTunes(`X:1\nT:A\n${fields}\nK:D\n${BAR.repeat(16)}`, noGrid)[0];
  assert.equal(read("R:reel").rhythm, "single reel");
  assert.equal(read("M:6/8").rhythm, "jig");
});

test("tonalités : toutes les écritures deviennent la même", () => {
  const cases = {
    Edor: "E dor",
    "E dorian": "E dor",
    Am: "A min",
    "Bb major": "Bb maj",
    D: "D maj",
  };
  for (const [written, expected] of Object.entries(cases)) {
    assert.equal(normalizeKey(written), expected, written);
  }
  assert.equal(normalizeKey("none"), "?");
});

test("ancien catalogue : mis à niveau une seule fois", () => {
  const catalogue = {
    tunes: [
      { title: "The Kesh", rhythm: "reel", bars: 16, abc: "X:1\nC:Ed Reavy\nK:D" },
      { title: "Gavotte", rhythm: "air", sty: "Kelly, Breton" },
    ],
    sty: ["Kelly", "Breton"],
  };
  assert.deepEqual(upgradeCatalogue(catalogue), {
    mustSave: true,
    renamedReels: 1,
    publishedTunes: 0,
  });
  const [kesh, gavotte] = catalogue.tunes;
  assert.deepEqual([kesh.title, kesh.rhythm, kesh.comp], ["Kesh", "single reel", "Ed Reavy"]);
  assert.deepEqual([gavotte.rhythm, gavotte.sty, gavotte.kl], ["slow air", "Breton", true]);
  assert.deepEqual(catalogue.sty, ["Breton"]);
  kesh.title = "The Kesh";
  assert.deepEqual(upgradeCatalogue(catalogue), {
    mustSave: false,
    renamedReels: 0,
    publishedTunes: 0,
  });
  assert.equal(kesh.title, "The Kesh");
});

test("anciennes suites visibles : leurs morceaux privés se montrent, une seule fois", () => {
  const catalogue = {
    tunes: [1, 2, 3, 4].map((id) => ({ id, title: `Air ${id}`, priv: 1 })),
    sets: [{ ids: ["1", 2] }, { ids: [3], priv: 1 }, { ids: [4], draft: 1 }],
  };
  assert.equal(upgradeCatalogue(catalogue).publishedTunes, 2);
  assert.deepEqual(
    catalogue.tunes.map(({ priv }) => priv),
    [undefined, undefined, 1, 1],
  );
  catalogue.tunes[0].priv = 1;
  assert.equal(upgradeCatalogue(catalogue).publishedTunes, 0);
  assert.equal(catalogue.tunes[0].priv, 1);
});

test("visibilité : change si une suite se cache, pas si une partition est corrigée", async () => {
  const { describeVisibility } = await import("../../src/js/shared/visible-tunes.js");
  const catalogue = { tunes: [{ id: 1, abc: "X:1" }], sets: [{ name: "Suite", ids: [1] }] };
  const before = describeVisibility(catalogue);
  catalogue.tunes[0].abc = "X:2";
  assert.equal(describeVisibility(catalogue), before);
  catalogue.sets[0].priv = 1;
  assert.notEqual(describeVisibility(catalogue), before);
});

test("catalogue visible : ni privé, ni brouillon, ni morceau à apprendre", () => {
  const tune = (id, extra) => ({ id, title: `Air ${id}`, ...extra });
  const catalogue = {
    tunes: [
      tune(1),
      tune(2, { priv: 1 }),
      tune(3, { draft: 1, fin: 1 }),
      tune(4, { learn: 1 }),
      tune(5, { learn: 1 }),
      tune(6, { learn: 1, fin: 1 }),
    ],
    sets: [
      { name: "Montrée", ids: [5, 1, 2, 3] },
      { name: "Vide", ids: [2] },
      { name: "Privée", ids: [1, 4], priv: 1 },
      { name: "En brouillon", ids: [1, 4], draft: 1 },
    ],
    songs: [{ title: "Montrée", pub: 1 }, { title: "Cachée" }],
  };
  const shown = buildPublicCatalogue(catalogue, {
    getGrid: () => "grille",
    getOtherGrids: () => undefined,
    getCategory: () => "reel",
    packSong: ({ title }) => title,
  });
  assert.deepEqual(
    shown.tunes.map(({ id, grid }) => [id, grid]),
    [
      ["1", "grille"],
      ["5", "grille"],
      ["6", "grille"],
    ],
  );
  assert.deepEqual(shown.sets, [
    { name: "Montrée", ids: ["5", "1"], hid: 2, cat: "reel", tr: undefined, kb: undefined },
  ]);
  assert.ok(!("learn" in shown.tunes[1]));
  assert.deepEqual(shown.songs, ["Montrée"]);
});

test("corrections : seule une partition vraiment modifiée compte, et seulement tant qu'on la garde", async () => {
  const { correctScore, isCorrected } = await import("../../src/js/shared/music/corrections.js");
  const tune = { abc: "X:1\nK:G\nGAB|" };
  correctScore(tune, "X:1\nT:Autre titre\nK:G\nG A B|");
  assert.equal(isCorrected(tune), false);
  correctScore(tune, "X:1\nK:G\nGAc|");
  assert.equal(isCorrected(tune), true);
  assert.equal(isCorrected({ ...tune, abc: "X:1\nK:G\nGAB|" }), false);
  assert.equal(isCorrected({ abc: tune.abc, cor: 1 }), false);
});

test("chanson publique : les paroles trouvées sur internet n'y sont pas", () => {
  const songs = [
    { title: "Écrite", ltx: "à moi", pub: 1 },
    { title: "Trouvée", ltx: "d'ailleurs", lweb: 1, pub: 1 },
  ];
  const { songs: shown } = buildPublicCatalogue({ tunes: [], songs }, { packSong: (song) => song });
  assert.deepEqual(
    shown.map(({ ltx }) => ltx),
    ["à moi", undefined],
  );
});

test("nom d'une suite : chaque titre perd son article", () => {
  assert.equal(
    cleanSetName("The Kesh / A Fig for a Kiss / An Phis"),
    "Kesh / Fig for a Kiss / Phis",
  );
  assert.equal(cleanSetName("Kesh, The / Banshee"), "Kesh / Banshee");
  assert.equal(cleanSetName("Reels in A / D"), "Reels in A / D");
  assert.equal(cleanSetName("Set A"), "Set A");
  assert.equal(cleanSetName("Theme / Another Jig"), "Theme / Another Jig");
});

test("un gros import ne donne jamais deux fois le même numéro", () => {
  const ids = Array.from({ length: 5000 }, createTuneId);
  assert.equal(new Set(ids.map(String)).size, ids.length);
});
