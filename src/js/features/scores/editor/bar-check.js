/** Contrôle des mesures : celles dont la durée ne correspond pas au chiffrage. Sans écran. */
import { last } from "../../../shared/lists.js";
import { numberBars, SECTION_BAR } from "../../../shared/music/bar-numbers.js";
import { getUnit, isSameLength, nameLength } from "../../../shared/abc/lengths.js";
import { getBarLength } from "./abc/score.js";

const measure = (bar) => bar.reduce((total, { length }) => total + length, 0);
const TOLERANCE = 1e-4;
const areClose = (a, b) => isSameLength(a, b) || Math.abs(a - b) < TOLERANCE;

/**
 * Rend `null` si le chiffrage est inconnu, sinon les mesures fausses : `[{ number, length, notes }]`.
 * Une levée, la mesure qui la complète et une dernière mesure en cours d'écriture sont acceptées.
 */
export function findWrongBars({ abc, bars, meter }) {
  const expected = getBarLength(meter);
  if (!expected || !Number.isFinite(expected)) return null;
  const lengths = bars.map(measure);
  const numbers = numberBars(lengths, expected, (index) => hasEdgeBefore(abc, bars, index));
  const measured = bars.map((notes, index) => ({
    index,
    number: numbers[index],
    length: lengths[index],
    notes,
  }));
  const isOpen = !/[|\]]$/.test(abc.trimEnd());
  const edges = measured.filter(({ index }) => isAtEdge(abc, bars, index));
  return measured.filter((bar) => {
    const { length, index } = bar;
    if (areClose(length, expected)) return false;
    if (length > expected) return true;
    if (index === 0 || (isOpen && index === measured.length - 1)) return false;
    const completes = (other) => other !== bar && areClose(other.length + length, expected);
    return !(edges.includes(bar) && edges.some(completes));
  });
}

/** Vrai si une partie, une reprise ou une fin commence ou s'arrête à cette mesure. */
function isAtEdge(abc, bars, index) {
  if (index === 0 || index === bars.length - 1) return true;
  return hasEdgeBefore(abc, bars, index) || hasEdgeBefore(abc, bars, index + 1);
}
const hasEdgeBefore = (abc, bars, index) =>
  SECTION_BAR.test(abc.slice(last(bars[index - 1]).end, bars[index][0].start));

const formatCount = (count) => String(Math.round(count * 100) / 100).replace(".", ",");
/** `Mesure 3 : 7 croches au lieu de 8 ▸` */
export function describeWrongBar({ number, length }, { abc, meter }) {
  const [numerator, denominator] = getUnit(abc);
  const unit = numerator / denominator;
  const count = length / unit;
  const name = nameLength([numerator, denominator]) + (count > 1 ? "s" : "");
  const expected = formatCount(getBarLength(meter) / unit);
  return `Mesure ${number} : ${formatCount(count)} ${name} au lieu de ${expected} ▸`;
}

export function summarizeCheck(wrongBars) {
  if (!wrongBars) return "Impossible de vérifier : mètre (M:) non reconnu.";
  const count = wrongBars.length;
  if (!count) return "✓ Toutes les mesures ont le bon nombre de temps.";
  const s = count > 1 ? "s" : "";
  return (
    `⚠ ${count} mesure${s} incomplète${s} ou trop longue${s} : en orange dans la partition, ` +
    `détail sous la partition.`
  );
}
