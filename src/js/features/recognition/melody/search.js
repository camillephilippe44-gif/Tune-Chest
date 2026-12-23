/** Compare une suite de notes à tous les morceaux : notes tapées, ou mélodie à transcrire. */
import { readMelody } from "../../../shared/music/abc-melody.js";
import { MODE_SHIFTS, parseKey, toNote } from "../../../shared/music/keys.js";
import { pause } from "../pause.js";
import { alignIntervals, alignPitches } from "./align.js";

/** Première comparaison, rapide, sur ces notes seulement. */
const FIRST_NOTES = 30;
const FEWEST_NOTES = 8;
const ALL_SHIFTS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
/** Tonalités probables prises en compte. */
const MAX_KEYS = 4;
/** Morceaux comparés en entier : les meilleurs par hauteurs, puis par écarts. */
const BEST_BY_PITCH = 25;
const BEST_BY_INTERVAL = 40;
const MAX_RESULTS = 25;
const OTHER_KEY_PENALTY = 4;
const PAUSE_EVERY = 100;
const FIRST_PASS_SHARE = 0.85;

/** Mélodies déjà lues, par clé de morceau. */
const melodies = new Map();
function getMelody(tune) {
  let melody = melodies.get(tune.k);
  if (!melody) {
    const { pitches } = readMelody(tune.abc);
    melody = { pitches, intervals: listIntervals(pitches) };
    melodies.set(tune.k, melody);
  }
  return melody;
}
const listIntervals = (pitches) => pitches.slice(1).map((pitch, index) => pitch - pitches[index]);

/**
 * `heard` : numéros MIDI. `key` : tonalité choisie ; `keys` : tonalités probables ; `from` :
 * première note du passage le plus net. Rend `[{ t: morceau, pct, shift }]`, le meilleur d'abord.
 */
export async function findMelody(heard, pool, options = {}, onProgress = () => {}) {
  const { rhythm, key, keys = [], from = 0 } = options;
  const beginning = heard.slice(from, from + FIRST_NOTES);
  const intervals = listIntervals(beginning);
  const heardKeys = key
    ? [parseKey(key)].filter(Boolean)
    : keys.slice(0, MAX_KEYS).map(({ note, mode }) => ({ note, shift: MODE_SHIFTS[mode] }));

  const candidates = [];
  for (const [index, tune] of pool.entries()) {
    if (rhythm && String(tune.rhythm || "").toLowerCase() !== rhythm) continue;
    const melody = getMelody(tune);
    if (melody.pitches.length < FEWEST_NOTES) continue;
    const shifts = listShifts(tune, heardKeys);
    candidates.push({
      tune,
      melody,
      shifts,
      byPitch: alignPitches(beginning, melody.pitches, shifts).score,
      byInterval: alignIntervals(intervals, melody.intervals),
    });
    if (index % PAUSE_EVERY !== 0) continue;
    onProgress((index / pool.length) * FIRST_PASS_SHARE);
    await pause();
  }

  const isKeySure = Boolean(key);
  const results = selectBest(candidates)
    .map((candidate) => compareWhole(heard, candidate, isKeySure))
    .sort((a, b) => b.pct - a.pct);
  onProgress(1);
  return results.slice(0, MAX_RESULTS);
}

/** Transpositions possibles : celles qui mènent aux tonalités entendues, sinon toutes. */
function listShifts(tune, heardKeys) {
  const tuneKey = parseKey(tune.key);
  if (!tuneKey || !heardKeys.length) return ALL_SHIFTS;
  const shifts = heardKeys.map(({ note }) => {
    const shift = toNote(tuneKey.note - note);
    return shift > 5 ? shift - 12 : shift;
  });
  return [...new Set(shifts)];
}

function selectBest(candidates) {
  const take = (name, count) => [...candidates].sort((a, b) => b[name] - a[name]).slice(0, count);
  const best = [...take("byPitch", BEST_BY_PITCH), ...take("byInterval", BEST_BY_INTERVAL)];
  return [...new Set(best)];
}

function compareWhole(heard, { tune, melody, shifts }, isKeySure) {
  const { score, shift } = alignPitches(heard, melody.pitches, ALL_SHIFTS);
  const percent = Math.max(0, Math.min(100, (100 * score) / (2 * heard.length)));
  const isExpectedKey = shifts.length < ALL_SHIFTS.length && shifts.includes(shift);
  const penalty = isExpectedKey || isKeySure ? 0 : OTHER_KEY_PENALTY;
  return { t: tune, pct: Math.max(0, percent - penalty), shift };
}
