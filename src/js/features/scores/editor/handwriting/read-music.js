/**
 * Lit de la musique écrite à la main sur une portée : la hauteur du rond donne la note ; le rond vide
 * ou plein, la queue, les crochets et les barres donnent la durée. Silences, ♯ ♭ ♮ et triolets :
 * `read-signs.js`. Aucun accès à l'écran. `strokes` en interlignes : y vaut 0 sur la ligne du haut et
 * 4 sur celle du bas.
 */
import { last } from "../../../../shared/lists.js";
import { attachSigns, isDotOf } from "./attach-signs.js";
import { cutStrokes, getLength as measureLength, measureBox } from "./pieces.js";
import { readSigns } from "./read-signs.js";

const DOT_SIZE = 0.45;
const HEAD_WIDTH = 2.6;
const HEAD_HEIGHT = 2.3;
const BEAM_WIDTH = 1.3;
/** Une barre de croches est plus large que haute, et ne revient pas sur elle-même. */
const BEAM_SLOPE = 0.65;
const BEAM_SPAN = 0.75;
const NEAR_X = 0.7;
const NEAR_Y = 0.9;
const NEAR_BEAM = 1.3;
/** Un rond vide n'a presque pas d'encre au milieu, et se referme. */
const HOLLOW_CENTER = 0.45;
const HOLLOW_INK = 0.05;
const HOLLOW_SIZE = 0.75;
const HOLLOW_OPENING = 0.6;
/** Une barre de mesure va presque d'un bord à l'autre de la portée. */
const STAFF_HEIGHT = 4;
const BAR_SLIP = 0.9;

/** Un rond noirci a plus d'encre, pour sa taille, qu'un crochet. */
const LEAST_HEAD_INK = 1.9;
/** Pause et demi-pause : un petit pavé plat, sous une ligne ou dessus. */
const BLOCK = { height: 0.72, ratio: 1.4, width: 0.6, top: 0.95, middle: 1.5, bottom: 2.1 };

/**
 * Rend `{ items, marks, unread }` : `items`, de gauche à droite, des notes `{ x, heads: [y],
 * accidentals: [sign], length: [1, 8], isJoined, triplet }` (`isJoined` : reliée à la suivante ;
 * `triplet` : place dans un triolet, 0 à 2 ; `isBare` : un rond sans queue), des silences
 * `{ x, isRest: true, length }` et des barres `{ x, isBar: true }` ; `marks` : signes sans note
 * nouvelle, pour celles déjà écrites (`correct-notes.js`) ; `unread` : morceaux non compris.
 */
export function readMusic(strokes) {
  const signs = readSigns(strokes);
  const { stems, pieces } = cutStrokes(signs.strokes);
  const all = pieces.map((points) => ({ points, box: measureBox(points) }));
  const beams = all.filter((piece) => isBeam(piece) && listBeamStems(piece, stems).length > 1);
  const others = all.filter((piece) => !beams.includes(piece));
  const dots = others.filter(({ box }) => Math.max(box.width, box.height) < DOT_SIZE);
  const blobs = mergeInside(others.filter((piece) => !dots.includes(piece)));

  const notes = [];
  const rests = [...signs.rests];
  const bars = [];
  const marks = [];
  let unread = 0;
  const owned = new Map(stems.map((stem) => [stem, []]));
  for (const blob of blobs) {
    const isKnown = blob.box.width <= HEAD_WIDTH && blob.box.height <= HEAD_HEIGHT;
    const stem = isKnown && findStem(blob, stems);
    if (stem) owned.get(stem).push(blob);
    else readAlone(blob, isKnown);
  }
  for (const [stem, near] of owned) {
    const { heads, flags } = sortBlobs(near, stem);
    const linked = beams.filter((beam) => listBeamStems(beam, stems).includes(stem));
    if (heads.length) {
      notes.push({ blobs: heads, stem, beams: linked, tails: flags.length + linked.length });
    } else if (isBarLine(stem)) bars.push({ x: stem.x, isBar: true });
    else marks.push({ kind: "stem", ...stem });
  }
  for (const { box } of dots) {
    const isNear = ({ blobs: heads }) => heads.some((head) => isDotOf(box, head.box));
    const note = notes.find(isNear) || rests.find((rest) => isDotOf(box, rest.box, true));
    if (note) note.isDotted = true;
    else marks.push({ kind: "dot", box });
  }
  notes.sort((a, b) => getX(a) - getX(b));
  const written = notes.map((note, index) => ({
    x: getX(note),
    heads: note.blobs.map(({ box }) => box.y),
    length: getLength(note),
    isJoined: Boolean(note.beams?.some((beam) => notes[index + 1]?.beams?.includes(beam))),
    ...(!note.stem && { isBare: true }),
  }));
  const silent = rests.map(({ x, length: [count, base], isDotted }) => ({
    x,
    isRest: true,
    length: isDotted ? [3 * count, base * 2] : [count, base],
  }));
  const items = [...written, ...silent, ...bars].sort((a, b) => a.x - b.x);
  return { items, marks: [...marks, ...attachSigns(items, signs)], unread };

  /** Un morceau sans queue. */
  function readAlone(blob, isKnown) {
    const { box, points } = blob;
    if (isKnown && isBlock(box)) {
      rests.push({ x: box.x, box, length: [1, box.y < BLOCK.middle ? 1 : 2] });
    } else if (isBeam(blob)) marks.push({ kind: "beam", box });
    else if (!isKnown) unread++;
    else if (isHollow(blob) || measureLength(points) / getSize(box) >= LEAST_HEAD_INK) {
      notes.push({ blobs: [blob], stem: null, tails: 0 });
    } else marks.push({ kind: "flag", box });
  }
}

const getSize = ({ width, height }) => Math.max(width, height);
const isBlock = ({ width, height, top, bottom }) =>
  height > 0.15 &&
  height <= BLOCK.height &&
  width >= Math.max(BLOCK.width, height * BLOCK.ratio) &&
  top >= BLOCK.top - 0.3 &&
  bottom <= BLOCK.bottom + 0.3;

const getX = ({ blobs: [{ box }] }) => box.x;

function getLength({ blobs, stem, tails, isDotted }) {
  const base = !tails && isHollow(blobs[0]) ? (stem ? 2 : 1) : 4 * 2 ** (tails || 0);
  return isDotted ? [3, base * 2] : [1, base];
}

function isBeam({ points, box }) {
  const [[startX], [endX]] = [points[0], last(points)];
  const isOneWay = Math.abs(endX - startX) >= box.width * BEAM_SPAN;
  const isFlat = box.height <= Math.max(DOT_SIZE, box.width * BEAM_SLOPE);
  return box.width >= BEAM_WIDTH && isFlat && isOneWay;
}

/** Queues que cette barre touche par un bout. */
function listBeamStems({ points, box }, stems) {
  return stems.filter(({ x, top, bottom }) => {
    if (x < box.left - NEAR_X || x > box.right + NEAR_X) return false;
    const [, y] = points.reduce((best, point) =>
      Math.abs(point[0] - x) < Math.abs(best[0] - x) ? point : best,
    );
    return Math.min(Math.abs(y - top), Math.abs(y - bottom)) < NEAR_BEAM;
  });
}

function findStem({ box }, stems) {
  let found = null;
  let closest = Infinity;
  for (const stem of stems) {
    const across = Math.max(box.left - stem.x, stem.x - box.right, 0);
    const down = Math.max(stem.top - box.bottom, box.top - stem.bottom, 0);
    const reach = isBarLine(stem) ? NEAR_X / 2 : NEAR_X;
    if (across > reach || down > NEAR_Y || across + down >= closest) continue;
    closest = across + down;
    found = stem;
  }
  return found;
}

/** Autour d'une queue : ronds à sa gauche en bas, ou à sa droite en haut ; le reste est crochet. */
function sortBlobs(blobs, { x }) {
  if (blobs.length < 2) return { heads: blobs, flags: [] };
  const onLeft = blobs.filter(({ box }) => box.x < x - 0.15);
  const roundest = blobs.reduce((best, blob) => (getInk(blob) > getInk(best) ? blob : best));
  const heads = onLeft.length ? onLeft : [roundest];
  return { heads, flags: blobs.filter((blob) => !heads.includes(blob)) };
}
/** Encre pour la taille : un rond en a plus qu'un crochet. */
const getInk = ({ points, box }) => points.length / Math.max(box.width, box.height);

const isBarLine = ({ top, bottom }) => top <= BAR_SLIP && bottom >= STAFF_HEIGHT - BAR_SLIP;

function isHollow({ points, box }) {
  if (Math.max(box.width, box.height) < HOLLOW_SIZE) return false;
  const [[startX, startY], [endX, endY]] = [points[0], last(points)];
  const opening = Math.hypot(endX - startX, endY - startY);
  if (opening > Math.max(box.width, box.height) * HOLLOW_OPENING) return false;
  const inside = points.filter(
    ([x, y]) =>
      Math.hypot((x - box.x) / (box.width / 2), (y - box.y) / (box.height / 2)) < HOLLOW_CENTER,
  );
  return inside.length <= points.length * HOLLOW_INK;
}

/** Un rond contourné puis rempli ne fait qu'un. */
function mergeInside(pieces) {
  const merged = [];
  for (const piece of pieces) {
    const known = merged.find(({ box }) => isInside(piece.box, box) || isInside(box, piece.box));
    if (!known) merged.push(piece);
    else {
      known.points = [...known.points, ...piece.points];
      known.box = measureBox(known.points);
    }
  }
  return merged;
}
const isInside = ({ x, y }, { left, right, top, bottom }) =>
  x >= left && x <= right && y >= top && y <= bottom;
