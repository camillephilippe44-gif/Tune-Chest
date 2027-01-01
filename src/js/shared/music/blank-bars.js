/**
 * Mesures préparées d'une partition à écrire : remplies de silences invisibles (`x`), un par croche,
 * que les notes remplacent. Elles ont ainsi la bonne durée et une largeur régulière dès le début.
 */
import { fromFraction } from "../abc/lengths.js";

const BLANK = "x";
const EIGHTH = [1, 8];
const SIXTEENTH = [1, 16];
const BARS_PER_LINE = 4;
const LAST_BAR_LINE = /\s*\|\]\s*$/;
const ANY_BAR_LINE = /[|\]:]\s*$/;
/** Levée : 2 croches, ou une seule dans une mesure ternaire. */
const PICKUP = 2;
const TERNARY_PICKUP = 1;

/** `length` : durée à remplir, en croches ; `unit` : durée de référence, `[1, 8]`. */
export function writeBlanks(length, unit = EIGHTH) {
  const sixteenths = Math.round(length * 2);
  const blanks = Array.from(
    { length: Math.floor(sixteenths / 2) },
    () => BLANK + fromFraction(EIGHTH, unit),
  );
  if (sixteenths % 2) blanks.unshift(BLANK + fromFraction(SIXTEENTH, unit));
  return blanks.join(" ");
}

const toEighths = ([count, base]) => (count * 8) / base;

/** `meter` : `[4, 4]`. */
function writeBars(meter, count, unit) {
  const bar = writeBlanks(toEighths(meter), unit);
  const lines = [];
  for (let first = 0; first < count; first += BARS_PER_LINE) {
    const size = Math.min(BARS_PER_LINE, count - first);
    lines.push(Array.from({ length: size }, () => bar).join(" | "));
  }
  return `${lines.join(" |\n")} |]`;
}

export function createBlankBars(meter, { count, hasPickup = false, unit }) {
  const isTernary = meter[1] === 8 && meter[0] % 3 === 0;
  const pickup = writeBlanks(isTernary ? TERNARY_PICKUP : PICKUP, unit);
  return `${hasPickup ? `${pickup} | ` : ""}${writeBars(meter, count, unit)}\n`;
}

/** Ajoute des mesures vides à la fin. */
export function appendBlankBars(abc, meter, { count, unit }) {
  const music = abc.trimEnd().replace(LAST_BAR_LINE, " |");
  const end = ANY_BAR_LINE.test(music) ? "\n" : " |\n";
  return `${music}${end}${writeBars(meter, count, unit)}\n`;
}

/** Reste-t-il des places libres dans cette partition ? */
export const hasBlankBars = (abc) =>
  /(^|[\s|])x\d*\/?\d*(?=[\s|]|$)/.test((abc || "").split(/^K:.*$/m)[1] || "");
