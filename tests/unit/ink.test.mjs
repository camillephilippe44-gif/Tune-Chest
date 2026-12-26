/** Stylet : contour des traits et endroit où défaire (src/js/shared/ink/, src/js/features/ink/). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  findLayerToUndo,
  isCardAnnotated,
  isEditorAnnotated,
  rememberLayer,
  toggleCard,
  toggleEditor,
} from "../../src/js/features/ink/state.js";
import { drawTraceOutline } from "../../src/js/shared/ink/trace-outline.js";

test("un trait vide ne dessine rien, un point dessine un disque", () => {
  assert.equal(drawTraceOutline({ p: [] }), "");
  assert.equal(drawTraceOutline({ p: [[10, 20]], w: 4 }), "M8 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z");
});

test("un trait est un contour fermé, plus épais quand on appuie", () => {
  const draw = (pressure) =>
    drawTraceOutline({ p: [0, 10, 20].map((x) => [x, 50, pressure]), w: 4 });
  assert.match(draw(0.5), /^M0\.0 52\.0.*Z$/);
  assert.match(draw(1), /^M0\.0 52\.9/);
});

test("une seule partition est annotée à la fois", () => {
  assert.equal(toggleCard(7), true);
  assert.equal(isCardAnnotated("7"), true);
  assert.equal(toggleEditor("7"), true);
  assert.equal(isCardAnnotated("7"), false);
  assert.equal(toggleEditor("7"), false);
  assert.equal(isEditorAnnotated("7"), false);
});

test("« défaire » ne touche que les traits de l'écran ouvert", () => {
  const tune = { ink: [{}], inkn: [{}], inke: [{}] };
  rememberLayer("inke");
  assert.equal(findLayerToUndo(tune, ["ink", "inkn"]), "ink");
  assert.equal(findLayerToUndo(tune, ["inke"]), "inke");
  rememberLayer("inkn");
  assert.equal(findLayerToUndo(tune, ["ink", "inkn"]), "inkn");
  assert.equal(findLayerToUndo({}, ["ink"]), undefined);
});

test("une partition annotée sur des lignes coupées les garde", async () => {
  const { getLinesMark, hasCutLines } = await import("../../src/js/features/ink/state.js");
  assert.equal(hasCutLines({}), false);
  assert.deepEqual(getLinesMark({}), {});
  assert.equal(hasCutLines({ ink: [{ p: [] }] }), false);
  assert.equal(hasCutLines({ ink: [{ p: [], l: 1 }] }), true);
  assert.deepEqual(getLinesMark({ ink: [{ p: [], l: 1 }] }), { l: 1 });
});
