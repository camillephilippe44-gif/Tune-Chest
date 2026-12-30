/** Accords d'une grille à jouer avec la partition. */
import {
  listChordStarts,
  SAME_CHORD,
  SILENCE,
  stripChordTiming,
} from "../../../shared/chord-timing.js";
import { last } from "../../../shared/lists.js";
import { listPlayedBars } from "../model/blocks.js";
import { listChordNotes } from "../../../shared/music/chord-notes.js";

const EIGHTH = 1 / 8;
const SHORTEST = 0.03;
const ROUNDING = 1e-6;

/**
 * Rend `[{ s: début, d: durée, c: notes }]`, en rondes : ce que la lecture attend. `null` si rien
 * n'est à jouer. Un accord dure jusqu'au suivant, au plus jusqu'à la fin de sa mesure, sauf si « % »
 * le prolonge.
 */
export function listChordEvents(grid, score) {
  if (!score?.playedBars || !grid.m?.length) return null;
  const { barLength, pickup, playedBars } = score;
  const gridBars = listPlayedBars(grid);
  const isMatching = gridBars.length === playedBars.length;
  const lastBar = grid.m.length - 1;
  const events = [];
  let heard = null;

  playedBars.forEach((writtenBar, order) => {
    const chords = grid.m[isMatching ? gridBars[order] : Math.min(writtenBar, lastBar)] || [];
    const barStart = pickup + order * barLength;
    const end = barStart + barLength;
    const starts = listChordStarts(chords, barLength);
    chords.forEach((chord, index) => {
      const isSame = chord === SAME_CHORD;
      if (isSame && index > 0) return;
      const previous = last(events);
      if (isSame && previous?.end >= barStart - ROUNDING) {
        previous.end = end;
        return;
      }
      if (!isSame) heard = stripChordTiming(chord);
      const isSilent = heard === SILENCE;
      const notes = isSilent ? null : heard && listChordNotes(heard);
      if (!isSilent && !notes) return;
      events.push({ start: Math.max(0, barStart + starts[index] * EIGHTH), end, notes });
    });
  });

  events.sort((a, b) => a.start - b.start);
  const played = events
    .map(({ start, end, notes }, index) => {
      const next = events[index + 1]?.start ?? Infinity;
      return { s: start, d: Math.max(SHORTEST, Math.min(next, end) - start), c: notes };
    })
    .filter(({ c: notes }) => notes);
  return played.length ? played : null;
}
