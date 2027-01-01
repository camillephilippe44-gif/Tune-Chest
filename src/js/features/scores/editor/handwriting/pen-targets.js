/** Ce qui se trouve sous le stylet : notes posées, notes et barres déjà écrites. */
import { MIDDLE_LINE } from "./drawn-notes.js";
import { getHeadBox, listBars, listSights } from "./staves.js";

const SLIP = 0.3;
/** En interlignes : aussi près, le stylet prend la note au lieu d'en poser une autre ; ou la barre. */
const OVER_NOTE = 0.8;
const OVER_BAR = 1.5;
/** Plus loin en hauteur, la note prise vient tout de suite sous le stylet. */
const HELD_HEIGHT = 0.8;

export const getMiddle = ({ left, right }) => (left + right) / 2;
/** Cette barre ou cette note est-elle sur cette portée ? */
export const isOnStaff = ({ top, bottom }, staff) => {
  const middle = (top + bottom) / 2;
  return middle >= staff.top - staff.gap * 3 && middle <= staff.bottom + staff.gap * 3;
};

/**
 * Note ou silence sous le stylet ; `y` en interlignes. Rend `{ y, isHeld, from }` avec `posed` ou
 * `written`, ou `null`.
 */
export function findTarget(score, pending, { x, y, staff, line }) {
  const { gap } = staff;
  const isNear = (target, reach) => Math.abs(target.x - x) <= gap * reach;
  const describe = (height) => ({
    y: height,
    isHeld: height != null && Math.abs(height - y) <= HELD_HEIGHT,
    from: y,
  });
  const posed = pending.find(
    (note) => note.kind !== "bar" && note.line === line && isNear(note, OVER_NOTE),
  );
  if (posed) return { ...describe(posed.y), posed };
  const [written] = listSights(score, staff)
    .map((sight) => ({ ...sight, x: sight.x * gap }))
    .filter((sight) => isNear(sight, OVER_NOTE))
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  return written ? { ...describe(written.heads[0]), written } : null;
}

/** Barre écrite la plus proche du stylet, sur cette portée. */
export function findBarLine(score, { x, staff }) {
  const near = listBars(score)
    .map((bar) => ({ bar, gap: Math.abs(getMiddle(bar.box) - x) }))
    .filter(({ bar, gap }) => gap <= staff.gap * OVER_BAR && isOnStaff(bar.box, staff))
    .sort((a, b) => a.gap - b.gap);
  return near[0]?.bar;
}

/** Ce qu'un griffonnage recouvre : `{ posed, notes: [numéro], bars }`. */
export function findScribbled(score, pending, box, { gap }) {
  const isWithin = (value, start, end) => value >= start - gap * SLIP && value <= end + gap * SLIP;
  const isUnder = (shape) =>
    shape &&
    isWithin(getMiddle(shape), box.left, box.right) &&
    isWithin((shape.top + shape.bottom) / 2, box.top, box.bottom);
  return {
    posed: pending.filter(({ x, y = MIDDLE_LINE, staff }) => {
      const height = staff.top + y * staff.gap;
      return isUnder({ left: x, right: x, top: height, bottom: height });
    }),
    notes: score.notes.flatMap((note, index) => (isUnder(getHeadBox(note)) ? [index] : [])),
    bars: listBars(score).filter(({ box: bar }) => isUnder(bar)),
  };
}
