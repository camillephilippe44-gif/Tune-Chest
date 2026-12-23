/** Diagrammes d'accords : doigtés, transposition des favoris, déplacement et noms d'une position. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  canMove,
  fitFirstFret,
  getStartFret,
  groupByNeckArea,
  listChordNames,
  listDegrees,
  moveFrets,
} from "../../src/js/features/diagrams/chord-shape.js";
import {
  guessFingering,
  parseFingering,
  reassignFinger,
} from "../../src/js/features/diagrams/fingering.js";
import { transposeShape } from "../../src/js/features/diagrams/move-shape.js";

const GUITAR = [40, 45, 50, 55, 59, 64];
const F_BARRE = [1, 3, 3, 2, 1, 1];
const NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

test("doigté naturel : l'index fait le barré, les autres doigts suivent les cases", () => {
  assert.deepEqual(guessFingering(F_BARRE), {
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, from: 0, to: 5 },
  });
  assert.deepEqual(guessFingering([-1, 3, 2, 0, 1, 0]), {
    fingers: [0, 3, 2, 0, 1, 0],
    barre: null,
  });
  assert.deepEqual(guessFingering([-1, -1, -1, -1]), { fingers: [0, 0, 0, 0], barre: null });
});

test("un doigté écrit doit correspondre au nombre de cordes", () => {
  assert.deepEqual(parseFingering(F_BARRE, "134211").barre, { fret: 1, from: 0, to: 5 });
  assert.equal(parseFingering(F_BARRE, "1342"), null);
  assert.equal(parseFingering(F_BARRE, undefined), null);
});

test("changer un doigt répartit les autres ; le pouce libère l'index", () => {
  assert.deepEqual(reassignFinger([-1, 3, 2, 0, 1, 0], 1, 4), [0, 4, 2, 0, 1, 0]);
  assert.deepEqual(reassignFinger(F_BARRE, 0, 5), [5, 3, 4, 2, 1, 1]);
});

test("déplacer : les cordes à vide deviennent un barré, ou restent à vide", () => {
  const e = [0, 2, 2, 1, 0, 0];
  assert.deepEqual(moveFrets(e, 1, true), F_BARRE);
  assert.deepEqual(moveFrets([-1, 0, 2, 2, 1, 0], 1, false), [-1, 0, 3, 3, 2, 0]);
  assert.equal(canMove(e, -1, true), false);
  assert.equal(canMove(F_BARRE, -1, true), true);
  assert.equal(canMove([17, -1, -1, -1], 1, true), false);
  assert.equal(getStartFret(e, true), 0);
  assert.equal(getStartFret(e, false), 1);
  assert.equal(getStartFret([-1, -1], true), null);
});

test("le manche affiché suit la position", () => {
  assert.equal(fitFirstFret([-1, 3, 5, 5, 5, 3], 7), 1);
  assert.equal(fitFirstFret([-1, 5, 7, 7, 7, 5], 1), 5);
  assert.equal(fitFirstFret([0, 0, 0, 0], 40), 13);
});

test("degrés et noms possibles d'une position", () => {
  const am7 = [-1, 0, 2, 0, 1, 0];
  assert.deepEqual(listDegrees(am7, GUITAR, 9), ["", "1", "5", "♭7", "♭3", "5"]);
  const chordTypes = [
    { id: "m7", intervals: [0, 3, 7, 10], optional: [7], complexity: 1.1 },
    { id: "6", intervals: [0, 4, 7, 9], optional: [7], complexity: 2 },
  ];
  const nameNote = (note) => NOTES[note];
  const names = listChordNames(am7, { openStrings: GUITAR, chordTypes, nameNote });
  assert.deepEqual(names, ["Am7", "C6/A"]);
  assert.deepEqual(
    listChordNames([0, -1, -1, -1, -1, -1], { openStrings: GUITAR, chordTypes, nameNote }),
    [],
  );
});

test("les positions sont rangées par région du manche", () => {
  const areas = groupByNeckArea([
    [12, 12],
    [5, 7],
    [0, 0],
    [2, 0],
  ]);
  assert.deepEqual(
    areas.map(({ positions }) => positions),
    [
      [
        [0, 0],
        [2, 0],
      ],
      [[5, 7]],
      [[12, 12]],
    ],
  );
});

test("un favori transposé garde les cordes à vide qui conviennent encore", () => {
  /* Am (x02210) un ton plus haut : Bm, la corde de Mi à vide est étouffée ou suit. */
  const moved = transposeShape([-1, 0, 2, 2, 1, 0], 2, {
    openStrings: GUITAR,
    chordNotes: new Set([11, 2, 6]),
    scaleNotes: new Set([2, 4, 6, 7, 9, 11, 1]),
  });
  assert.deepEqual(moved, [-1, 2, 4, 4, 3, 0]);
});
