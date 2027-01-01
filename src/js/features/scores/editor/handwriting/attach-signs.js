/** Rattache ♯ ♭ ♮, points et triolets aux notes écrites en même temps. Aucun accès à l'écran. */
const NEAR_Y = 0.9;
const DOT_REACH = 1.9;
const ACCIDENTAL_REACH = 3.4;
/** Le 3 est au milieu de ses trois notes, à peu près. */
const TRIPLET_REACH = 1.6;
const TRIPLET_COUNT = 3;

export function isDotOf(dot, box, isRest = false) {
  const isBeside = dot.x > box.right && dot.x < box.right + DOT_REACH;
  return isBeside && Math.abs(dot.y - (isRest ? dot.y : box.y)) < NEAR_Y;
}

/** Note, et rond de cette note, que cette altération précède : `{ note, index }` ou `null`. */
export function findAltered({ x, y }, notes) {
  let found = null;
  for (const note of notes) {
    const gap = note.x - x;
    if (gap <= 0 || gap > ACCIDENTAL_REACH || (found && gap >= found.gap)) continue;
    const gaps = (note.heads || []).map((head) => Math.abs(head - y));
    const index = gaps.indexOf(Math.min(...gaps));
    if (gaps[index] <= NEAR_Y) found = { note, index, gap };
  }
  return found;
}

/** Trois notes de même durée autour du chiffre, ou `null`. `isAllowed` reçoit les trois. */
export function findTriplet({ x }, notes, isAllowed) {
  let found = null;
  let closest = TRIPLET_REACH;
  for (let index = 0; index + TRIPLET_COUNT <= notes.length; index++) {
    const three = notes.slice(index, index + TRIPLET_COUNT);
    const gap = Math.abs((three[0].x + three[2].x) / 2 - x);
    if (gap >= closest || !isAllowed(three)) continue;
    closest = gap;
    found = three;
  }
  return found;
}

const isNewTriplet = (notes) =>
  notes.every(
    ({ isBar, length, triplet }) => !isBar && triplet == null && isSame(length, notes[0].length),
  );
const isSame = ([a, b], [c, d]) => a * d === b * c;

/** Complète `items` et rend les signes restés sans note : `[{ kind, x, y, sign }]`. */
export function attachSigns(items, { accidentals, triplets }) {
  const marks = [];
  for (const accidental of accidentals) {
    const altered = findAltered(accidental, items);
    if (!altered) {
      marks.push({ kind: "accidental", ...accidental });
      continue;
    }
    altered.note.accidentals ??= [];
    altered.note.accidentals[altered.index] = accidental.sign;
  }
  for (const triplet of triplets) {
    const three = findTriplet(triplet, items, isNewTriplet);
    three?.forEach((note, index) => Object.assign(note, { triplet: index }));
    if (!three) marks.push({ kind: "triplet", ...triplet });
  }
  return marks;
}
