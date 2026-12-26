/** Analyse d'un enregistrement : ses notes, sa tonalité, et les morceaux qui lui ressemblent. */
import { keepMelody } from "../../shared/audio/band-filter.js";
import { findMelodicWindow } from "../../shared/audio/melodic-window.js";
import { ANALYSIS_RATE } from "./audio/decode.js";
import { estimateKeys } from "./audio/key-estimate.js";
import { findNotes } from "./audio/note-segments.js";
import { trackPitch } from "./audio/pitch-track.js";
import { hasSeveralPlayers } from "./audio/several-players.js";
import { findMelody } from "./melody/search.js";
import { findTunes } from "./session/find.js";
import { prepareBase } from "./session/tune-base.js";
import { getPoolSignature, loadTunePool } from "./tune-pool.js";
import { writeAbc } from "./transcription/abc.js";

const LONGEST_SECONDS = 60;
const PITCH_SHARE = 0.3;
export const FEWEST_NOTES = 6;
/** Notes demandées pour transcrire un passage d'un enregistrement du dictaphone. */
const FEWEST_NOTES_IN_PASSAGE = 12;

/**
 * `samples` à 16 000 Hz ; `onProgress(part, message)`.
 * Rend `{ notes, keys, results, poolSize, isByMelody }`.
 */
export function analyze(samples, options, onProgress) {
  const start = samples.subarray(0, LONGEST_SECONDS * ANALYSIS_RATE);
  if (options.isTranscribing) return analyzeMelody(start, options, onProgress);
  return analyzeSound(start, options, onProgress);
}

/**
 * Écoute les notes, et reconnaît si une personne joue seule ou si plusieurs jouent ensemble :
 * à plusieurs, on réécoute la mélodie sans les accompagnateurs.
 */
async function listenToNotes(samples, onProgress) {
  const pitches = await trackPitch(samples, { onProgress });
  if (!hasSeveralPlayers(pitches)) return { notes: findNotes(pitches), isSession: false };
  const melody = keepMelody(samples, ANALYSIS_RATE);
  const notes = findNotes(await trackPitch(melody, { isSession: true, onProgress }));
  return { notes, isSession: true };
}

/** Cherche le morceau dans le son entier : marche aussi à plusieurs. */
async function analyzeSound(samples, { rhythm, key }, onProgress) {
  onProgress(0, "Analyse des notes…");
  const { notes, isSession } = await listenToNotes(samples);
  const pool = await loadTunePool();
  const results = await findTunesInPool(
    samples,
    pool,
    // Le jeu lent n'est essayé que pour une personne seule : à plusieurs, il trompe la recherche.
    { rhythm, key, isSlow: !isSession },
    onProgress,
  );
  return {
    notes,
    keys: estimateKeys(notes),
    results,
    poolSize: pool.length,
    isByMelody: false,
  };
}

/** Écrit d'abord les notes, puis cherche un morceau qui leur ressemble. */
async function analyzeMelody(samples, { rhythm, key }, onProgress) {
  const { notes, isSession } = await listenToNotes(samples, (part) =>
    onProgress(part * PITCH_SHARE, "Analyse des notes…"),
  );
  if (notes.length < FEWEST_NOTES) return { notes, keys: [], results: [], isByMelody: true };

  const keys = estimateKeys(notes);
  const pool = await loadTunePool();
  const message = `Comparaison avec ${pool.length} morceaux…`;
  const results = await findMelody(
    notes.map((note) => note.p),
    pool,
    { rhythm, key, keys, from: isSession ? findMelodicWindow(notes) : 0 },
    (part) => onProgress(PITCH_SHARE + part * (1 - PITCH_SHARE), message),
  );
  return { notes, keys, results, poolSize: pool.length, isByMelody: true };
}

/** Rend `[{ t: morceau, pct, shift }]`, du plus au moins ressemblant. */
export const findTunesInPool = (samples, pool, options, onProgress) =>
  findTunes(
    samples,
    (onPrepared) => prepareBase(pool, getPoolSignature(pool), onPrepared),
    options,
    onProgress,
  );

/** Écrit en ABC un passage de session. Rend `null` si trop peu de notes sont nettes. */
export async function transcribePassage(samples) {
  const notes = findNotes(await trackPitch(samples, { isSession: true }));
  return notes.length < FEWEST_NOTES_IN_PASSAGE ? null : writeAbc(notes);
}
