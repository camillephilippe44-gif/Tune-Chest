/** Remplit des figures au hasard, sans jouer deux fois un morceau dans le programme. */
import { chooseTunes } from "./fill-figure.js";
import { listPlayableTunes, usesAllTunes } from "./programs.js";
import { findOtherPlace } from "./repeats.js";

/** Une danse sans durée fixe reste telle quelle. Rend `false` si les mesures ne tombent pas juste. */
export function fillFigure(figure, program, includesOthers) {
  if (!figure.bars) return true;
  figure.items = [];
  const tunes = listPlayableTunes(figure, usesAllTunes(includesOthers));
  const unused = tunes.filter((tune) => !findOtherPlace(program, tune));
  const choice = chooseTunes(figure.bars, unused);
  figure.items = choice?.items || [];
  return choice?.gap === 0;
}

/** Vide des figures puis les remplit. Rend le nombre de celles qui ne tombent pas juste. */
export function refillFigures(figures, program, includesOthers) {
  const timed = figures.filter(({ bars }) => bars);
  for (const figure of timed) figure.items = [];
  return timed.filter((figure) => !fillFigure(figure, program, includesOthers)).length;
}
