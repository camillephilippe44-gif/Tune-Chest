/** Accords en couleur (src/js/shared/chord-timing.js) : la couleur suit l'accord. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  formatTypedChord,
  readTypedText,
  setChordColor,
  stripChordTiming,
} from "../../src/js/shared/chord-timing.js";
import { readChord } from "../../src/js/shared/music/bar-places.js";
import { transposeChord } from "../../src/js/shared/music/chord-names.js";
import { moveChord } from "../../src/js/features/free-sheet/timing.js";
import { simplifyBar } from "../../src/js/features/grids/model/chord-name.js";

test("la couleur se met, se change et s'enlève sans toucher au décalage", () => {
  assert.equal(setChordColor("G>", "!"), "G>!");
  assert.equal(setChordColor("G>!", "="), "G>=");
  assert.equal(setChordColor("G>=", ""), "G>");
  assert.equal(stripChordTiming("D/F#>!"), "D/F#");
});

test("elle suit l'accord : transposé, décalé, changé de type, retapé", () => {
  assert.equal(transposeChord("G7!", 2), "A7!");
  assert.equal(
    moveChord("G~", () => ({ eighths: 1, beats: 0 })),
    "G>~",
  );
  assert.deepEqual(readChord("Dm7/A_&"), { root: "D", quality: "m7", bass: "A", timing: "_&" });
  assert.equal(formatTypedChord("G>!"), "G▶🔴");
  assert.equal(readTypedText("G▶🔴 D"), "G>! D");
});

test("en accords simplifiés, un accord répété en couleur reste montré", () => {
  const parse = () => ({ intervals: [0, 4, 7] });
  assert.deepEqual(simplifyBar(["G", "G", "G!"], "s", parse), ["G", "%", "G!"]);
});

test("une couleur choisie dans la palette suit l'accord comme les autres", () => {
  const own = "{b5de00}";
  assert.equal(setChordColor("Gb7/D>!", own), `Gb7/D>${own}`);
  assert.equal(setChordColor(`G${own}`, "="), "G=");
  assert.equal(stripChordTiming(`F#m${own}`), "F#m");
  assert.equal(transposeChord(`G7${own}`, 2), `A7${own}`);
  assert.equal(readTypedText(formatTypedChord(`G>${own}`)), `G>${own}`);
  assert.deepEqual(readChord(`Dm7/A${own}`), {
    root: "D",
    quality: "m7",
    bass: "A",
    timing: own,
  });
});
