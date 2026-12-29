/** Clavier : touches de commande, mesures choisies, page suivante. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSelection,
  extendSelection,
  listSelected,
  selectBar,
} from "../../src/js/features/grids/model/selection.js";
import { hasCommand, isPressingButton, isWritingSpace } from "../../src/js/shared/keyboard.js";
import { turnPage } from "../../src/js/shared/turn-page.js";

test("⌘ ou Ctrl, mais pas AltGr", () => {
  assert.equal(hasCommand({ metaKey: true }), true);
  assert.equal(hasCommand({ ctrlKey: true, altKey: false }), true);
  assert.equal(hasCommand({ ctrlKey: true, altKey: true }), false);
});

test("espace : jamais un bouton ; un espace dans un texte, la lecture ailleurs", () => {
  const button = { tagName: "BUTTON", matches: () => true };
  assert.equal(isPressingButton({ key: " ", target: button }), false);
  assert.equal(isPressingButton({ key: "Enter", target: button }), true);
  assert.equal(isWritingSpace({ target: button }), false);
  assert.equal(isWritingSpace({ target: { tagName: "SELECT" } }), false);
  assert.equal(isWritingSpace({ target: { tagName: "INPUT", type: "checkbox" } }), false);
  assert.equal(isWritingSpace({ target: { tagName: "INPUT", type: "search" } }), true);
  assert.equal(isWritingSpace({ target: { tagName: "TEXTAREA" } }), true);
});

test("Majuscule + flèches : la suite de mesures grandit, rétrécit et change de côté", () => {
  const selection = createSelection();
  selectBar(selection, 3);
  const extend = (step) => {
    extendSelection(selection, step, 8);
    return listSelected(selection);
  };
  assert.deepEqual(extend(1), [3, 4]);
  assert.deepEqual(extend(1), [3, 4, 5]);
  assert.deepEqual(extend(-1), [3, 4]);
  assert.deepEqual(extend(-1), [3]);
  assert.deepEqual(extend(-1), [2, 3]);
  assert.deepEqual(extend(-4), [0, 1, 2, 3]);
  assert.deepEqual(extend(1), [1, 2, 3]);
  assert.deepEqual(extend(4), [3, 4, 5]);
  assert.deepEqual(extend(4), [3, 4, 5, 6, 7]);
});

test("page suivante : avance dans la page, puis dit qu'on est au bout", () => {
  const moves = [];
  const scroller = {
    scrollTop: 0,
    clientHeight: 100,
    scrollHeight: 300,
    scrollBy: ({ top }) => moves.push(top),
  };
  assert.equal(turnPage(scroller, -1), false);
  assert.equal(turnPage(scroller, 1), true);
  assert.deepEqual(moves, [85]);
  scroller.scrollTop = 200;
  assert.equal(turnPage(scroller, 1), false);
});
