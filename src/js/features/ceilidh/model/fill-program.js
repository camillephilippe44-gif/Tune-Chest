/** Remplit des figures au hasard, sans jouer deux fois un morceau dans le programme. */
import { chooseTunes } from "./fill-figure.js";
import { listPlayableTunes, usesAllTunes } from "./programs.js";
import { findOtherPlace } from "./repeats.js";

/** Rend `false` si les mesures ne tombent pas juste. */
export function fillFigure(figure, program, includesOthers) {
  figure.items = [];
  const tunes = listPlayableTunes(figure, usesAllTunes(includesOthers));
  const unused = tunes.filter((tune) => !findOtherPlace(program, tune));
  const choice = chooseTunes(figure.bars, unused);
  figure.items = choice?.items || [];
  return choice?.gap === 0;
}

/** Vide des figures puis les remplit. Rend le nombre de celles qui ne tombent pas juste. */
export function refillFigures(figures, program, includesOthers) {
  for (const figure of figures) figure.items = [];
  return figures.filter((figure) => !fillFigure(figure, program, includesOthers)).length;
}
