/** Grille d'après les accords écrits au-dessus d'une partition. */
import { SAME_CHORD } from "../../../shared/chord-timing.js";
import {
  hasPickup,
  listWrittenBars,
  markBars,
  orderBars,
} from "../../../shared/music/score-bars.js";
import { hasWrittenChords, isChordName } from "../../../shared/music/written-chords.js";
import { foldRepeats } from "../model/fold-repeats.js";
import { readScore } from "./hidden-score.js";

const MAX_CHORDS_PER_BAR = 4;
const BARS_PER_LINE = 4;

/** Rend `{ m, k, rep }`, ou `null` sans accord écrit. */
export function readGridFromScore(abc) {
  if (!hasWrittenChords(abc)) return null;
  return readScore(abc, createGrid);
}

function createGrid(visual) {
  const bars = listWrittenBars(visual);
  if (hasPickup(visual, bars)) bars.shift();
  const chords = bars.map(listBarChords);
  if (!chords.some(({ length }) => length)) return null;
  const { playedBars } = orderBars(visual.noteTimings || [], markBars(visual));
  if (!playedBars.length) return { m: chords, k: BARS_PER_LINE };
  const played = playedBars.map((bar) => chords[Math.min(bar, chords.length - 1)]);
  const { bars: m, repeats: rep } = foldRepeats(holdChords(played));
  return { m, k: BARS_PER_LINE, rep };
}

function listBarChords(notes) {
  const names = notes
    .flatMap(({ element }) => element.chord || [])
    .map(({ name }) =>
      String(name || "")
        .replace(/♭/g, "b")
        .replace(/♯/g, "#")
        .trim(),
    )
    .filter(isChordName);
  return names.filter((name, index) => name !== names[index - 1]).slice(0, MAX_CHORDS_PER_BAR);
}

/** Une mesure sans accord prolonge la précédente. */
function holdChords(bars) {
  const first = bars.findIndex(({ length }) => length);
  return bars.map((bar, index) => (bar.length || index < first ? bar : [SAME_CHORD]));
}
