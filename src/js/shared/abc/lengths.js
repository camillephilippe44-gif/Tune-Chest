/** Durées écrites en ABC : `3/2`, `/`, `//`… Aucun accès à l'écran. */
const UNIT_FIELD = /^L:\s*(\d+)\/(\d+)/m;
const USUAL_UNIT = [1, 8];
const NAMES = {
  "1/1": "ronde",
  "3/4": "blanche pointée",
  "1/2": "blanche",
  "3/8": "noire pointée",
  "1/4": "noire",
  "3/16": "croche pointée",
  "1/8": "croche",
  "3/32": "double-croche pointée",
  "1/16": "double-croche",
  "1/32": "triple-croche",
};

const findCommonDivisor = (a, b) => (b ? findCommonDivisor(b, a % b) : a);
export function simplify([numerator, denominator]) {
  const divisor = findCommonDivisor(numerator, denominator);
  return [numerator / divisor, denominator / divisor];
}

/** `3/2` → `[3, 2]` ; `//` → `[1, 4]`. */
export function readLength(text) {
  const match = /^(\d*)((?:\/\d*)*)$/.exec(text || "");
  if (!match) return [1, 1];
  const [, numerator, divisions] = match;
  const denominator = (divisions.match(/\/\d*/g) || [])
    .map((division) => (division.length > 1 ? Number(division.slice(1)) : 2))
    .reduce((product, factor) => product * factor, 1);
  return [numerator ? Number(numerator) : 1, denominator];
}

export function writeLength(length) {
  const [numerator, denominator] = simplify(length);
  if (denominator === 1) return numerator === 1 ? "" : String(numerator);
  if (numerator > 1) return `${numerator}/${denominator}`;
  return denominator === 2 ? "/" : `/${denominator}`;
}

export function scaleLength(text, numerator, denominator) {
  const [currentNumerator, currentDenominator] = readLength(text);
  return writeLength([currentNumerator * numerator, currentDenominator * denominator]);
}

/** Durée de référence de la partition (champ `L:`), en fraction de ronde. */
export function getUnit(abc) {
  const match = UNIT_FIELD.exec(abc);
  return match ? [Number(match[1]), Number(match[2])] : USUAL_UNIT;
}

/** Durée écrite → fraction de ronde. */
export function toFraction(text, unit) {
  const [numerator, denominator] = readLength(text);
  return simplify([numerator * unit[0], denominator * unit[1]]);
}
export function toWholeNotes(text, unit) {
  const [numerator, denominator] = toFraction(text, unit);
  return numerator / denominator;
}

/** Fraction de ronde → durée écrite. */
export const fromFraction = ([numerator, denominator], unit) =>
  writeLength([numerator * unit[1], denominator * unit[0]]);

/** `noire pointée`, ou `5/16 de ronde` si la durée n'a pas de nom. */
export function nameLength(fraction) {
  const key = simplify(fraction).join("/");
  return NAMES[key] || `${key} de ronde`;
}

const TOLERANCE = 1e-6;
export const isSameLength = (a, b) => Math.abs(a - b) < TOLERANCE;
