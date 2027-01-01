/** Silences, altérations et triolets écrits au stylet ; notes corrigées par-dessus. */
import assert from "node:assert/strict";
import test from "node:test";
import { correctNotes } from "../../src/js/features/scores/editor/handwriting/correct-notes.js";
import { readMusic } from "../../src/js/features/scores/editor/handwriting/read-music.js";
import { writeMusic } from "../../src/js/features/scores/editor/handwriting/write-music.js";

const WRITERS = 40;
/** Tremblement toujours le même d'un essai à l'autre. */
function createHand(seed) {
  let state = seed * 7919 + 17;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const around = (reach) => (random() * 2 - 1) * reach;
  const size = 1 + around(0.15);
  const lean = around(0.12);
  const shake = (x, y) => [x + around(0.045), y + around(0.045)];
  const ellipse = (x, y, { turns = 1, width = 0.62, height = 0.42 } = {}) => {
    const count = 26 * turns;
    return Array.from({ length: count + 1 }, (_, index) => {
      const angle = (index / 26) * 2 * Math.PI;
      const reach = (turns > 1 ? 1 - index / count : 1) * size;
      return shake(x + Math.cos(angle) * width * reach, y + Math.sin(angle) * height * reach);
    });
  };
  return {
    ellipse,
    /** Points suivis, à l'endroit `x, y`. */
    draw: (x, y, ...points) =>
      points.slice(1).flatMap(([toX, toY], index) =>
        Array.from({ length: 13 }, (_, step) => {
          const [fromX, fromY] = points[index];
          const across = (fromX + ((toX - fromX) * step) / 12) * size;
          const down = (fromY + ((toY - fromY) * step) / 12) * size;
          return shake(x + across - down * lean, y + down);
        }),
      ),
    filled: (x, y) => ellipse(x, y, { turns: 3 }),
  };
}

const quarter = (hand, x, y) => [hand.filled(x, y), hand.draw(x + 0.6, y, [0, 0], [0.05, -3.2])];
const sharp = ({ draw }, x, y) => [
  draw(x - 0.25, y - 1.2, [0, 0], [0, 2.4]),
  draw(x + 0.3, y - 1.3, [0, 0], [0, 2.4]),
  draw(x - 0.7, y - 0.3, [0, 0], [1.4, -0.2]),
  draw(x - 0.7, y + 0.4, [0, 0], [1.4, -0.2]),
];
const flat = ({ draw }, x, y) => [
  draw(x, y - 2, [0, 0], [0, 2.5], [0.5, 2.1], [0.7, 1.7], [0.4, 1.5], [0, 1.9]),
];
const flatInTwo = ({ draw }, x, y) => [
  draw(x, y - 2, [0, 0], [0, 2.5]),
  draw(x, y, [0, -0.3], [0.45, -0.45], [0.65, -0.1], [0.3, 0.3], [0, 0.5]),
];
const natural = ({ draw }, x, y) => [
  draw(x - 0.35, y - 1.5, [0, 0], [0, 2.1], [0.7, 1.9]),
  draw(x - 0.35, y - 0.5, [0, 0], [0.7, -0.2], [0.7, 2]),
];
const quarterRest = ({ draw }, x) => [
  draw(x, 0.6, [0.1, 0], [0.8, 0.8], [0.3, 1.4], [0.9, 2.2], [0.3, 2.1], [0.6, 2.9]),
];
const eighthRest = ({ draw }, x) => [
  draw(x, 1, [0, 0.15], [0.15, 0.45], [0.5, 0.45], [0.9, 0], [0.45, 2]),
];
const sixteenthRest = ({ draw }, x) => [
  draw(x, 1, [0, 0.05], [0.2, 0.45], [1.1, 0], [0.4, 2.4]),
  draw(x, 1.9, [-0.15, 0], [0.05, 0.4], [0.7, 0.1]),
];
const three = ({ draw }, x, y) => [
  draw(x, y, [0, 0.1], [0.4, 0], [0.65, 0.25], [0.25, 0.6], [0.7, 0.85], [0.55, 1.25], [0, 1.25]),
];

const describe = ({ heads, accidentals, length, isBar, isRest, triplet }) => {
  if (isBar) return "|";
  const name = isRest ? "z" : heads.map((y) => Math.round(y * 2) / 2).join("+");
  return `${(accidentals || []).join("")}${name}:${length.join("/")}${triplet == null ? "" : "t"}`;
};

/** Le même dessin par plusieurs mains : presque toutes doivent être comprises. */
function check(name, write, expected, least = 0.95) {
  test(name, () => {
    const failures = [];
    for (let seed = 1; seed <= WRITERS; seed++) {
      const { items, marks, unread } = readMusic(write(createHand(seed)));
      const read = [...items.map(describe), ...marks.map(({ kind }) => `(${kind})`)].join(" ");
      if (read !== expected || unread) failures.push(read);
    }
    const share = 1 - failures.length / WRITERS;
    assert.ok(share >= least, `${share} : ${[...new Set(failures)].slice(0, 6).join(" ; ")}`);
  });
}

check("dièse devant une noire", (h) => [...sharp(h, 2, 2), ...quarter(h, 4, 2)], "^2:1/4");
check("dièse écrit après sa noire", (h) => [...quarter(h, 4, 3), ...sharp(h, 2, 3)], "^3:1/4");
check("bémol d'un trait", (h) => [...flat(h, 2, 2), ...quarter(h, 4, 2)], "_2:1/4");
check("bémol en deux traits", (h) => [...flatInTwo(h, 2, 2), ...quarter(h, 4, 2)], "_2:1/4");
check("bécarre", (h) => [...natural(h, 2, 2), ...quarter(h, 4, 2)], "=2:1/4");
check("soupir", (h) => quarterRest(h, 2), "z:1/4");
check("demi-soupir", (h) => eighthRest(h, 2), "z:1/8");
check("quart de soupir", (h) => sixteenthRest(h, 2), "z:1/16");
check(
  "soupir entre deux noires",
  (h) => [...quarter(h, 1, 3), ...quarterRest(h, 3.5), ...quarter(h, 7, 2)],
  "3:1/4 z:1/4 2:1/4",
);
check("pause", ({ ellipse }) => [ellipse(3, 1.25, { width: 0.6, height: 0.24 })], "z:1/1");
check("demi-pause", ({ ellipse }) => [ellipse(3, 1.75, { width: 0.6, height: 0.24 })], "z:1/2");
check(
  "triolet de croches",
  (hand) => [
    ...quarter(hand, 2, 3),
    ...quarter(hand, 5, 2.5),
    ...quarter(hand, 8, 3),
    hand.draw(2.65, -0.2, [0, 0], [6.6, -0.3]),
    ...three(hand, 5.2, -2.6),
  ],
  "3:1/8t 2.5:1/8t 3:1/8t",
);
check(
  "deux doubles-croches",
  (hand) => [
    ...quarter(hand, 2, 3),
    ...quarter(hand, 5, 2.5),
    hand.draw(2.65, -0.25, [0, 0], [3, -0.4]),
    hand.draw(2.65, 0.45, [0, 0], [3, -0.4]),
  ],
  "3:1/16 2.5:1/16",
);
check(
  "croche à crochet, queue vers le bas",
  (hand) => [
    hand.filled(2, 1),
    hand.draw(1.4, 1, [0, 0], [0, 3.2]),
    hand.draw(1.4, 4.2, [0, 0], [0.6, -0.5], [0.7, -1.2]),
  ],
  "1:1/8",
);
check("signes seuls, pour des notes déjà écrites", (h) => [...sharp(h, 2, 2)], "(accidental)");
check("3 seul", (h) => three(h, 5, -2.6), "(triplet)");

// Notes déjà écrites
const HEAD = "M:4/4\nL:1/8\nK:G\n";
function open(music, heads) {
  const abc = HEAD + music;
  const notes = [...music.matchAll(/(?:\(3)?[A-Ga-gz]\d?/g)].map(({ 0: text, index }) => {
    const textStart = HEAD.length + index;
    const end = textStart + text.length;
    const length = Number(/\d$/.exec(text.replace("(3", ""))?.[0] || 1) / 8;
    return { start: textStart, textStart, end, textEnd: end, length };
  });
  const sights = notes.map((_, index) => ({ index, x: 2 + index * 4, heads: [heads[index]] }));
  return { score: { abc, notes, meter: { num: 4, den: 4 } }, sights };
}
function correct({ score, sights }, { items = [], marks = [] }) {
  const { items: left, changes } = correctNotes(score, { items, marks, unread: 0 }, sights);
  const places = sights.map(({ x, index }) => ({ x, position: score.notes[index].textEnd }));
  return writeMusic(score, left, places, changes).abc?.slice(HEAD.length);
}
const write = (x, pitch, length, more) => ({ x, pitches: [pitch], length, ...more });
const box = (left, right, y) => ({ left, right, x: (left + right) / 2, y, top: y, bottom: y });

test("écrire sur une note la remplace, à côté en ajoute une", () => {
  const tune = open("G2 A2", [3, 2.5]);
  assert.equal(correct(tune, { items: [write(2.3, 6, [1, 8])] }), "B A2");
  assert.equal(correct(tune, { items: [{ x: 6, isRest: true, length: [1, 4] }] }), "G2 z2");
  assert.equal(correct(tune, { items: [write(4, 6, [1, 4])] }), "G2 B2  A2");
  const joined = open("GA B2", [3, 2.5, 2]);
  assert.equal(correct(joined, { items: [write(6, 8, [1, 4])] }), "Gd B2");
});

test("un rond seul s'ajoute à la note, noircit une blanche, ou griffonne une note pleine", () => {
  const bare = (pitch) => ({ items: [write(2, pitch, [1, 4], { isBare: true })] });
  assert.equal(correct(open("G2 A2", [3, 2.5]), bare(6)), "[GB]2 A2");
  assert.equal(correct(open("G4 A2", [3, 2.5]), bare(4)), "G2 A2");
  assert.equal(correct(open("G2 A2", [3, 2.5]), bare(4)), " A2");
});

test("signes ajoutés après coup : altération, crochet, point, barre, triolet", () => {
  const tune = open("G2 A2", [3, 2.5]);
  const mark = (one) => correct(tune, { marks: [one] });
  assert.equal(mark({ kind: "accidental", sign: "_", x: 4, y: 2.4 }), "G2 _A2");
  assert.equal(mark({ kind: "flag", box: box(2.6, 3.4, 0.2) }), "G A2");
  assert.equal(mark({ kind: "dot", box: box(3.1, 3.2, 3) }), "G3 A2");
  assert.equal(mark({ kind: "beam", box: box(2.6, 6.6, -0.3) }), "GA");
  assert.equal(
    correct(open("GA", [3, 2.5]), { marks: [{ kind: "beam", box: box(2.6, 6.6, 0.3) }] }),
    "G/A/",
  );
  const triplet = { marks: [{ kind: "triplet", x: 6.2, y: -2 }] };
  assert.equal(correct(open("G A B c", [3, 2.5, 2, 1.5]), triplet), "(3G A B c");
  assert.equal(mark({ kind: "flag", box: box(20, 21, 0) }), undefined);
});

test("la mesure se ferme aussi avec des silences et des triolets", () => {
  const { score } = open("", []);
  const notes = [4, 5, 6].map((pitch, index) => write(index, pitch, [1, 8], { triplet: index }));
  const rest = { x: 5, isRest: true, length: [3, 4] };
  assert.match(writeMusic(score, [...notes, rest], []).abc, /\(3GAB z6 \| \n$/);
});
