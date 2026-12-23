/** Partage : contenu envoyé, code des liens, export MusicXML (src/js/features/share/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  createShareContent,
  describeContent,
  listLighterContents,
} from "../../src/js/features/share/content.js";
import { decodeShare, encodeShare } from "../../src/js/features/share/link-code.js";
import { writeChord } from "../../src/js/features/share/musicxml/chords.js";
import { describeDuration } from "../../src/js/features/share/musicxml/notes.js";
import { writeMusicXml } from "../../src/js/features/share/musicxml/score.js";

const grid = { m: [["D"]] };
const tune = {
  id: 7,
  title: "Kesh",
  rhythm: "jig",
  key: "G",
  abc: "K:G\nGAB|",
  grid,
  note: "à moi",
};
const tools = { listPublicGrids: () => [grid, { m: [["G"]] }], getCategory: () => "jig" };

test("les notes personnelles et les répertoires ne partent pas", () => {
  const sets = [{ name: "Jigs", ids: [7], ctx: ["Bal"] }];
  const content = createShareContent({ tunes: [tune], sets }, tools);
  assert.equal("note" in content.tunes[0], false);
  assert.equal(content.tunes[0].id, "7");
  assert.deepEqual(content.tunes[0].galt, [{ m: [["G"]] }]);
  assert.deepEqual(content.sets[0].ctx, []);
  assert.equal("sl" in content, false);
});

test("pour un QR code, l'histoire puis les grilles sont retirées", () => {
  const content = createShareContent({ tunes: [{ ...tune, hist: "Vieux" }], sets: [] }, tools);
  const [full, light, lightest] = listLighterContents(content);
  assert.equal(full.tunes[0].hist, "Vieux");
  assert.equal("hist" in light.tunes[0], false);
  assert.deepEqual(light.tunes[0].grid, grid);
  assert.equal("grid" in lightest.tunes[0], false);
});

test("résumé de ce qui part", () => {
  assert.equal(describeContent({ tunes: [tune], sets: [] }), "1 morceau · 1 grille");
  assert.equal(
    describeContent({ tunes: [tune, tune], sets: [{}, {}], setlist: {} }),
    "2 morceaux · 2 suites · la setlist · 2 grilles",
  );
});

test("un lien rend exactement ce qui a été partagé", async () => {
  const content = { title: "Céilí 🎶", list: [1, 2] };
  const code = await encodeShare(content);
  assert.match(code, /^TCQ1:[\w-]+$/);
  assert.deepEqual(await decodeShare(`https://exemple.fr/#tc=${code}`), content);
  assert.equal(await decodeShare("rien ici"), null);
});

test("accords et durées en MusicXML", () => {
  assert.match(writeChord("F#m7/C#"), /<root-alter>1<.*minor-seventh.*<bass-step>C</);
  assert.match(writeChord("D°7"), /diminished-seventh/);
  assert.equal(writeChord("N.C."), "");
  assert.deepEqual(describeDuration(0.375), { type: "quarter", dots: 1 });
  assert.deepEqual(describeDuration(0.4), { type: "eighth", dots: 0 });
});

test("une altération dure jusqu'à la fin de la mesure", () => {
  const note = (pitch, accidental) => ({
    el_type: "note",
    duration: 0.25,
    pitches: [{ pitch, accidental }],
  });
  const bar = { el_type: "bar", type: "bar_thin" };
  const key = { accidentals: [{ note: "f", acc: "sharp" }] };
  const voice = [note(3, "natural"), note(3), bar, note(3), bar];
  const score = { metaText: { title: "A & B" }, lines: [{ staff: [{ key, voices: [voice] }] }] };
  const xml = writeMusicXml([score], "A & B");
  const [first, second] = xml.split("</measure>");
  assert.equal(first.includes("<alter>"), false);
  assert.equal(second.match(/<alter>1<\/alter>/g).length, 1);
  assert.match(xml, /<work-title>A &amp; B<\/work-title>/);
  assert.match(xml, /<fifths>1<\/fifths>/);
});
