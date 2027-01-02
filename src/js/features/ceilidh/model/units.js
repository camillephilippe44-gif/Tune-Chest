/**
 * Parties d'un tour, par morceaux de 8 mesures : A A′ B B′. Un musicien ajuste la durée d'une figure en
 * enlevant ou en ajoutant une partie, jamais moins. Calcul pur, testé par
 * tests/unit/ceilidh-units.test.mjs.
 */
import { getUsualPartLength } from "../../../core/tunes/abc-sections.js";
import { measureParts } from "../../../core/tunes/measure-tune.js";
import { last } from "../../../shared/lists.js";

const UNIT_BARS = 8;
const PRIME = "′";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

/** `[{ name, bars }]` ; `bars` : mesures d'un tour. Vide si l'on ne sait pas le découper. */
export function listUnits({ bars, parts, abc }) {
  return findPartLengths({ bars, parts, abc }).flatMap((length, part) => {
    const count = length % UNIT_BARS ? 1 : length / UNIT_BARS;
    return Array.from({ length: count }, (_, index) => ({
      name: LETTERS[part] + PRIME.repeat(index),
      bars: length / count,
    }));
  });
}

/** D'après la partition si elle dit la même durée, sinon des parties égales. */
function findPartLengths({ bars, parts, abc }) {
  if (!bars) return [];
  const written = abc ? measureParts(abc) : [];
  if (written.length > 1 && sum(written) === bars) return written;
  const count = [Number(parts), bars / getUsualPartLength(bars)].find(
    (one) => one > 0 && Number.isInteger(one) && Number.isInteger(bars / one),
  );
  if (!count || count > LETTERS.length) return [];
  return Array.from({ length: count }, () => bars / count);
}

/** « ×2 + AA′ » ; `removed` : parties enlevées de chaque tour. */
export function describeTours(units, removed) {
  const pieces = [];
  for (const missing of removed) {
    const isWhole = !missing.length;
    const previous = last(pieces);
    if (isWhole && previous?.times) previous.times += 1;
    else if (isWhole) pieces.push({ times: 1 });
    else {
      const played = units.filter((_, index) => !missing.includes(index));
      pieces.push({ names: played.map(({ name }) => name).join("") });
    }
  }
  return pieces.map(({ times, names }) => names || `×${times}`).join(" + ");
}
