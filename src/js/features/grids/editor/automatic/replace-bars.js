/** Prend quelques mesures d'une proposition automatique. Aucun accès à l'écran. */
import { SAME_CHORD } from "../../../../shared/chord-timing.js";
import { last } from "../../../../shared/lists.js";
import { listPlayedBars } from "../../model/blocks.js";

const isHeld = (bar) => !bar.length || (bar.length === 1 && bar[0] === SAME_CHORD);

/**
 * Remplace les mesures `selected` de la grille par celles jouées au même moment dans `proposal`.
 * Rend le nombre de mesures changées, ou `null` si les deux grilles n'ont pas la même longueur.
 */
export function replaceBars(grid, proposal, selected) {
  const gridBars = listPlayedBars(grid);
  const proposedBars = listPlayedBars(proposal);
  if (gridBars.length !== proposedBars.length) return null;
  const written = writeHeldChords(proposedBars.map((index) => proposal.m[index] || []));
  const remaining = new Set(selected);
  gridBars.forEach((index, order) => {
    if (remaining.delete(index)) grid.m[index] = written[order];
  });
  return selected.length - remaining.size;
}

/** « % » et mesures vides deviennent l'accord qu'ils prolongent : ils changent peut-être de voisins. */
function writeHeldChords(bars) {
  let heard = [];
  return bars.map((bar) => {
    const chords = isHeld(bar)
      ? heard.length
        ? [last(heard)]
        : [...bar]
      : bar.map((chord, index) =>
          chord === SAME_CHORD ? (index ? bar[index - 1] : last(heard) || chord) : chord,
        );
    heard = chords.filter((chord) => chord !== SAME_CHORD);
    return chords;
  });
}
