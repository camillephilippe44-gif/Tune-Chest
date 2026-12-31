/**
 * Découper une mesure en la dessinant : un trait au stylet devient le découpage qui lui ressemble.
 * Aucun accès à l'écran.
 *
 * Coordonnées de -1 à 1 dans la case, le haut vers 1. Un découpage est fait de demi-traits qui
 * partent du centre, vers un coin ou vers le haut. En affichage classique, la mesure est coupée par
 * des traits verticaux : seule compte la place du trait, même un peu penché ou trop court.
 */
import { last } from "../lists.js";
import { CONTINUES, isChord, listParts, SPLITS, splitBar } from "./bar-places.js";

const [TOP_LEFT, TOP_RIGHT] = ["tl", "tr"];
const [BOTTOM_LEFT, BOTTOM_RIGHT] = ["bl", "br"];
const TOP = "t";
/** Direction de chaque demi-trait, et sa longueur jusqu'au bord. */
export const RAYS = {
  [TOP_LEFT]: [-1, 1],
  [TOP_RIGHT]: [1, 1],
  [BOTTOM_LEFT]: [-1, -1],
  [BOTTOM_RIGHT]: [1, -1],
  [TOP]: [0, 1],
};

export const WHOLE = "1";
export const HALVES = "1/2,1/2";
const QUARTERS = "1/4,1/4,1/4,1/4";
const THIRDS = "1/3,1/3,1/3";
const LONG_THEN_SHORT = "2/3,1/3";
const SHORT_THEN_LONG = "1/3,2/3";

/** Demi-traits de chaque forme, dans l'ordre alphabétique, dans le sens horaire. */
const SHAPES = {
  [WHOLE]: "",
  [HALVES]: "bl,tr",
  "3/4,1/4": "bl,br",
  "1/4,3/4": "bl,tl",
  "1/2,1/4,1/4": "bl,br,tr",
  "1/4,1/4,1/2": "bl,tl,tr",
  "1/4,1/2,1/4": "bl,br,tl",
  [QUARTERS]: "bl,br,tl,tr",
  [LONG_THEN_SHORT]: "br,t",
  [SHORT_THEN_LONG]: "bl,t",
  [THIRDS]: "bl,br,t",
};
/** Dans l'autre sens, le trait du haut à droite remplace celui du bas à gauche. */
const COUNTERCLOCKWISE_SHAPES = {
  ...SHAPES,
  "3/4,1/4": "br,tr",
  "1/4,3/4": "tl,tr",
  "1/4,1/2,1/4": "br,tl,tr",
};
const getShapes = (isCounterclockwise) => (isCounterclockwise ? COUNTERCLOCKWISE_SHAPES : SHAPES);
/** Une seule diagonale, tracée dans l'autre sens : deux accords. */
const OTHER_DIAGONAL = "br,tl";

/** Un demi-trait est reconnu s'il suit sa direction, du centre presque jusqu'au bord. */
const WIDEST_GAP = 0.32;
const NEAR_CENTER = 0.45;
const NEAR_EDGE = 0.55;
/** Un angle passe près du centre ; ses deux branches sont droites, et assez longues. */
const WIDEST_CORNER = 0.36;
const SHORTEST_BRANCH = 0.6;
/** Un trait vertical, de haut en bas, coupe la mesure à cet endroit. */
const WIDEST_VERTICAL = 0.4;
const VERTICAL_REACH = 0.5;
/** Au-delà de la case, ce n'est plus un découpage. */
const FARTHEST = 2;
const STEPS_BETWEEN_POINTS = 8;
const LONG_ENOUGH = 0.9;
const WIDEST_LEANING = 0.6;
/** En affichage classique : hauteur du trait, largeur, et débordement permis en haut et en bas. */
const UPRIGHT = { minHeight: 0.4, maxWidth: 2.4, farthest: 4.5 };
/** Sur un trait déjà là, on ne coupe pas à côté. En trois temps, le milieu fait 2 + 1. */
const SAME_PLACE = 0.06;
const TRIPLE_MIDDLE = 0.45;

export const getBeats = (wanted) => SPLITS.find(({ shape }) => shape === wanted).beats;
/** Début de chaque accord, en part de la mesure. */
export const listStarts = (beats) =>
  beats.flatMap((beat, index) => (beat === CONTINUES ? [] : [index / beats.length]));

/** Découpage écrit dans une mesure, tel qu'il est dessiné. */
export function readShape(bar, isTriple = false) {
  const parts = listParts(bar);
  if (parts.length === 1) return WHOLE;
  const total = parts.reduce((sum, { length }) => sum + length, 0);
  const written = parts.map(({ index }) => index / total).join();
  const found = SPLITS.find(({ beats }) => listStarts(beats).join() === written)?.shape;
  if (isTriple && (found === HALVES || !found)) {
    return parts.length === 2 ? LONG_THEN_SHORT : THIRDS;
  }
  return found || QUARTERS;
}

/** Rapproche les points d'un trait rapide. */
function fillGaps(points) {
  return points.flatMap(([x, y], index) => {
    const [nextX, nextY] = points[index + 1] || [x, y];
    return Array.from({ length: STEPS_BETWEEN_POINTS }, (_, step) => {
      const progress = step / STEPS_BETWEEN_POINTS;
      return [x + (nextX - x) * progress, y + (nextY - y) * progress];
    });
  });
}

function hasRay(points, [towardX, towardY]) {
  const length = Math.hypot(towardX, towardY);
  const along = points
    .filter(([x, y]) => Math.abs(x * towardY - y * towardX) / length < WIDEST_GAP)
    .map(([x, y]) => (x * towardX + y * towardY) / length ** 2)
    .filter((distance) => distance > 0);
  return Math.min(...along) < NEAR_CENTER && Math.max(...along) > NEAR_EDGE;
}

/** Lit un trait : `{ cut }` pour une verticale, `{ rays }` sinon ; `null` s'il ne découpe rien. */
export function readStroke(stroke) {
  const points = fillGaps(stroke);
  if (points.some((point) => point.some((value) => Math.abs(value) > FARTHEST))) return null;
  const across = points.map(([x]) => x);
  const up = points.map(([, y]) => y);
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const isTall = Math.min(...up) < -VERTICAL_REACH && Math.max(...up) > VERTICAL_REACH;
  if (isTall && right - left < WIDEST_VERTICAL) return { cut: ((left + right) / 2 + 1) / 2 };
  const rays = Object.keys(RAYS).filter((name) => hasRay(points, RAYS[name]));
  return rays.length ? { rays } : guessStroke(stroke);
}

/**
 * Vrai pour un angle tracé d'un seul geste : d'un coin au centre, puis vers un autre coin. Aucune
 * lettre n'a cette forme, à la taille de la case.
 */
export function isCorner(stroke) {
  const points = fillGaps(stroke);
  const distances = points.map(([x, y]) => Math.hypot(x, y));
  const nearest = Math.min(...distances);
  const turn = distances.indexOf(nearest);
  if (nearest > WIDEST_CORNER || (readStroke(stroke)?.rays || []).length < 2) return false;
  return isBranch(points.slice(0, turn + 1)) && isBranch(points.slice(turn));
}

/** Du centre presque jusqu'au bord, en ligne droite. */
function isBranch(points) {
  const [[startX, startY], [endX, endY]] = [points[0], last(points)];
  const [across, up] = [endX - startX, endY - startY];
  const length = Math.hypot(across, up);
  return (
    length > SHORTEST_BRANCH &&
    points.every(
      ([x, y]) => Math.abs((x - startX) * up - (y - startY) * across) / length < WIDEST_CORNER,
    )
  );
}

/** Trait mal centré, mais long : son sens suffit. */
function guessStroke(points) {
  const [[startX, startY], [endX, endY]] = [points[0], last(points)];
  const [across, up] = [endX - startX, endY - startY];
  if (Math.abs(up) < LONG_ENOUGH) return null;
  if (Math.abs(across) < WIDEST_LEANING) return { cut: ((startX + endX) / 2 + 1) / 2 };
  if (Math.abs(across) < LONG_ENOUGH) return null;
  return { rays: across * up > 0 ? [BOTTOM_LEFT, TOP_RIGHT] : [BOTTOM_RIGHT, TOP_LEFT] };
}

/** Affichage classique : où le trait coupe la mesure, de 0 à 1 ; `null` s'il ne découpe rien. */
export function readUprightCut(stroke) {
  const across = stroke.map(([x]) => x);
  const up = stroke.map(([, y]) => y);
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [bottom, top] = [Math.min(...up), Math.max(...up)];
  const { minHeight, maxWidth, farthest } = UPRIGHT;
  const isUpright = top - bottom >= minHeight && right - left <= maxWidth;
  const middle = (left + right) / 2;
  const isInside = Math.abs(middle) < 1 && bottom > -farthest && top < farthest;
  return isUpright && isInside ? (middle + 1) / 2 : null;
}

function findShape(rays, { isTriple, isCounterclockwise }) {
  const has = (name) => rays.has(name);
  const hasCorner = has(TOP_LEFT) || has(TOP_RIGHT);
  if (has(TOP) && (isTriple || !hasCorner)) {
    if (has(BOTTOM_LEFT) && has(BOTTOM_RIGHT)) return THIRDS;
    if (has(BOTTOM_RIGHT)) return LONG_THEN_SHORT;
    return has(BOTTOM_LEFT) ? SHORT_THEN_LONG : null;
  }
  const corners = [...rays].filter((name) => name !== TOP).sort();
  const drawn = corners.join();
  if (isTriple) {
    if (corners.length > 2) return THIRDS;
    const isShortFirst = drawn === "bl,tl" || drawn === "tl,tr";
    return isShortFirst ? SHORT_THEN_LONG : LONG_THEN_SHORT;
  }
  return completeShape(corners, isCounterclockwise);
}

/**
 * Forme à quatre temps de ces demi-traits. Le trait qui sépare le dernier temps du premier est
 * toujours là : s'il manque, il est ajouté.
 */
export function completeShape(corners, isCounterclockwise) {
  if ([...corners].sort().join() === OTHER_DIAGONAL) return HALVES;
  const closing = isCounterclockwise ? TOP_RIGHT : BOTTOM_LEFT;
  if (corners.length === 1 && corners[0] === closing) return HALVES;
  return findDrawnShape(new Set([...corners, closing]), isCounterclockwise);
}

/** Demi-traits d'une forme, tels qu'ils sont dessinés. */
export const listRays = (shape, isCounterclockwise) =>
  getShapes(isCounterclockwise)[shape].split(",").filter(Boolean);

export function findDrawnShape(rays, isCounterclockwise) {
  const shapes = getShapes(isCounterclockwise);
  const drawn = [...rays].sort().join();
  return Object.keys(shapes).find((shape) => shapes[shape] === drawn);
}

function findNearest(places, cut, isThirds) {
  if (isThirds && places.length > 1) return places[cut < TRIPLE_MIDDLE ? 0 : 1];
  const distances = places.map((place) => Math.abs(place - cut));
  return places[distances.indexOf(Math.min(...distances))];
}

/** Coupe à la place libre la plus proche : un trait à droite du milieu, déjà coupé, vise le quart. */
function cutAt(shape, cut, isTriple) {
  const isThirds = isTriple || shape.includes("/3");
  const current = listStarts(getBeats(shape));
  const places = (isThirds ? [1 / 3, 2 / 3] : [1 / 4, 1 / 2, 3 / 4]).filter(
    (place) => !current.includes(place),
  );
  const isAlreadyCut = current.some((start) => Math.abs(start - cut) < SAME_PLACE);
  if (isAlreadyCut || !places.length) return shape;
  const starts = [...current, findNearest(places, cut, isThirds)].sort((a, b) => a - b);
  return SPLITS.find(({ beats }) => listStarts(beats).join() === starts.join()).shape;
}

/**
 * Ajoute un trait à une mesure. `drawn` : demi-traits déjà tracés dans cette mesure, s'ils sont plus
 * précis que sa forme. Rend `{ shape, rays }` ; `shape` vaut `null` tant que le dessin est inachevé.
 */
export function addStroke(
  bar,
  stroke,
  { isTriple = false, isCounterclockwise = false, isSlanted = true, drawn },
) {
  const current = readShape(bar, isTriple);
  if (!isSlanted) {
    const cut = readUprightCut(stroke);
    return cut === null ? null : { shape: cutAt(current, cut, isTriple), rays: null };
  }
  const read = readStroke(stroke);
  if (!read) return null;
  if (read.cut !== undefined) return { shape: cutAt(current, read.cut, isTriple), rays: null };
  const known = drawn || listRays(current, isCounterclockwise);
  const rays = new Set([...known, ...read.rays]);
  return { shape: findShape(rays, { isTriple, isCounterclockwise }), rays: [...rays] };
}

/** Découpe la mesure : chaque accord garde sa place dans le temps quand elle existe encore. */
export function recutBar(bar, shape, isTriple = false) {
  const current = getBeats(readShape(bar, isTriple));
  const beats = getBeats(shape);
  const { bar: written } = splitBar(bar, current);
  const chords = new Map(
    listParts(written)
      .filter(({ chord }) => isChord(chord))
      .map(({ chord, index }) => [index / Math.max(1, written.length), chord]),
  );
  const starts = listStarts(beats);
  if ([...chords.keys()].some((start) => !starts.includes(start))) return splitBar(bar, beats).bar;
  if (shape === WHOLE) return [...chords.values()];
  return beats.map((beat, index) =>
    beat === CONTINUES ? CONTINUES : chords.get(index / beats.length) || "",
  );
}
