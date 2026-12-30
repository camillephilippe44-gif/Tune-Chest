/** Écrit les accords d'une grille au-dessus des notes d'une partition. */
import { listChordStarts, SAME_CHORD, stripChordTiming } from "../../../shared/chord-timing.js";
import {
  getMeter,
  hasPickup,
  listWrittenBars,
  markBars,
  orderBars,
} from "../../../shared/music/score-bars.js";
import { extractChords } from "../../../shared/music/written-chords.js";
import { readScore } from "./hidden-score.js";
import { matchBars } from "./match-bars.js";

const EIGHTH = 1 / 8;
const TOLERANCE = 1e-6;

/**
 * `selected` : numéros des mesures de la grille à écrire ; les autres gardent leurs accords. Rend
 * `null` si c'est impossible.
 */
export function writeChordsInScore(abc, grid, selected = null) {
  if (!Array.isArray(grid?.m)) return null;
  const { abc: cleaned, removed } = extractChords(abc);
  const score = readScoreBars(cleaned);
  if (!score) return null;
  const findGridBar = matchBars(grid, score.playedBars);
  const isSelected = (bar) => !selected || selected.has(findGridBar(bar));

  const written = placeChords(score, (bar) => (isSelected(bar) ? grid.m[findGridBar(bar)] : null));
  if (!written.length) return null;
  const kept = selected ? removed.filter((chord) => !isReplaced(chord, score, isSelected)) : [];
  return insertChords(cleaned, [...written, ...kept]);
}

/** `{ pickup, bars, barLength, playedBars }` : notes de chaque mesure, `{ position, time }`. */
export const readScoreBars = (abc) => readScore(abc, measureScore);

function measureScore(visual) {
  const bars = listWrittenBars(visual);
  const { playedBars } = orderBars(visual.noteTimings || [], markBars(visual));
  if (!playedBars.length) return null;
  const pickup = hasPickup(visual, bars) ? bars.shift() : [];
  const toNotes = (notes) =>
    notes
      .map(({ element, time }) => ({ position: element.startChar, time }))
      .filter(({ position }) => position != null);
  return {
    pickup: toNotes(pickup),
    bars: bars.map(toNotes),
    barLength: getMeter(visual).length,
    playedBars,
  };
}

/** `getChords(mesure)` : accords à écrire. Rend `[{ position, text }]`. */
function placeChords({ bars, barLength }, getChords) {
  const texts = new Map();
  bars.forEach((notes, bar) => {
    const chords = (getChords(bar) || []).filter(Boolean);
    listChordStarts(chords, barLength).forEach((start, index) => {
      if (chords[index] === SAME_CHORD || !notes.length) return;
      const note = findNote({ notes, before: bars[bar - 1], start, barLength });
      if (!note || texts.has(note.position)) return;
      texts.set(note.position, `"${stripChordTiming(chords[index])}"`);
    });
  });
  return [...texts].map(([position, text]) => ({ position, text }));
}

/** Première note à partir du moment de l'accord ; un accord avancé va sur la mesure d'avant. */
function findNote({ notes, before, start, barLength }) {
  const isEarly = start < 0 && before?.length;
  const time = isEarly ? barLength + start * EIGHTH : Math.max(0, start) * EIGHTH;
  return (isEarly ? before : notes).find((note) => note.time >= time - TOLERANCE);
}

/** Vrai si l'accord retiré était sur une mesure réécrite. */
function isReplaced(chord, { pickup, bars }, isSelected) {
  const isAfter = ({ position }) => position >= chord.position;
  if (pickup.some(isAfter)) return false;
  const bar = bars.findIndex((notes) => notes.some(isAfter));
  return bar >= 0 && isSelected(bar);
}

function insertChords(abc, chords) {
  const sorted = [...chords].sort((a, b) => b.position - a.position);
  return sorted.reduce(
    (text, { position, text: chord }) => text.slice(0, position) + chord + text.slice(position),
    abc,
  );
}
