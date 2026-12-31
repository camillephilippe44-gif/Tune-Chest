/** Trait qui coupe la mesure, ou barre d'une lettre (src/js/shared/ink/long-line.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  isLongLine,
  isStraight,
  isTallerThan,
  isTouching,
} from "../../src/js/shared/ink/long-line.js";

const HEIGHT = 66;
const LINE = [
  [50, 4],
  [51, 30],
  [50, 62],
];

test("un long trait droit coupe, une lettre ou un trait courbe non", () => {
  assert.equal(isLongLine(LINE, HEIGHT), true);
  assert.equal(
    isLongLine(
      [
        [50, 20],
        [50, 50],
      ],
      HEIGHT,
    ),
    false,
  );
  assert.equal(
    isLongLine(
      [
        [50, 4],
        [90, 30],
        [50, 62],
      ],
      HEIGHT,
    ),
    false,
  );
});

test("la boucle d'un « D » touche sa barre, l'accord d'à côté non", () => {
  const bowl = [
    [53, 6],
    [80, 30],
    [52, 60],
  ];
  const next = bowl.map(([x, y]) => [x + 30, y]);
  assert.equal(isTouching(bowl, [LINE], HEIGHT), true);
  assert.equal(isTouching(next, [LINE], HEIGHT), false);
});

test("deux diagonales tracées très vite se croisent", () => {
  const down = [
    [0, 0],
    [150, 66],
  ];
  const up = [
    [0, 66],
    [150, 0],
  ];
  assert.equal(isTouching(up, [down], HEIGHT), true);
});

test("la barre d'une basse n'est pas plus haute que l'accord", () => {
  const letter = [
    [10, 10],
    [30, 50],
  ];
  const slash = [
    [44, 8],
    [36, 56],
  ];
  assert.equal(isTallerThan(slash, [letter]), false);
  assert.equal(isTallerThan(LINE, [letter]), true);
});

test("un vrai stylet tremble : un trait droit reste un trait", () => {
  const shaky = Array.from({ length: 70 }, (_, index) => [
    150 - index * 2 + (index % 2 ? 2 : -2),
    4 + index * 0.8 + (index % 3 ? 1.5 : -2),
  ]);
  assert.equal(isLongLine(shaky, HEIGHT), true);
});

test("un « C » ou un aller-retour n'est pas droit", () => {
  const round = [
    [30, 5],
    [8, 14],
    [5, 30],
    [12, 50],
    [32, 58],
  ];
  assert.equal(isStraight(round), false);
  assert.equal(
    isStraight([
      [0, 0],
      [0, 60],
      [0, 5],
      [0, 58],
    ]),
    false,
  );
});
