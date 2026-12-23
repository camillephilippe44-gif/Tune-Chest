/** Styles régionaux et compositeurs des morceaux. */
import { getData, getTunes } from "../../bridges/common.js";

const USUAL_STYLES = [
  "Donegal",
  "Sligo",
  "Clare",
  "Kerry",
  "Sliabh Luachra",
  "Galway",
  "Cap-Breton",
  "Écossais",
];

/** Un morceau peut avoir plusieurs styles, écrits « Donegal, Écossais ». */
export const splitStyles = (tune) =>
  String(tune?.sty || "")
    .split(/\s*,\s*/)
    .filter(Boolean);

export const hasStyle = (tune, style) => splitStyles(tune).includes(style);

export const listStyles = () => [
  ...new Set([...USUAL_STYLES, ...(getData().sty || []), ...getTunes().flatMap(splitStyles)]),
];

export function setStyle(tune, style, isWanted) {
  const others = splitStyles(tune).filter((other) => other !== style);
  tune.sty = (isWanted ? [...others, style] : others).join(", ");
}

export const listComposers = () => listDistinct(getTunes().map((tune) => tune.comp));

/** Valeurs différentes, sans les vides, par ordre alphabétique. */
export const listDistinct = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
