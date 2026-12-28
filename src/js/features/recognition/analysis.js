/** Analyse d'un enregistrement : ses notes, ou les morceaux qui lui ressemblent. */
import { raiseVolume } from "../../shared/audio/auto-gain.js";
import { keepMelody } from "../../shared/audio/band-filter.js";
import { ANALYSIS_RATE } from "./audio/decode.js";
import { findNotes } from "./audio/note-segments.js";
import { trackPitch } from "./audio/pitch-track.js";
import { hasSeveralPlayers } from "./audio/several-players.js";
import { findTunes } from "./session/find.js";
import { buildBase, prepareBase } from "./session/tune-base.js";
import { getPoolSignature, loadTunePool } from "./tune-pool.js";
import { writeAbc } from "./transcription/abc.js";

const LONGEST_SECONDS = 60;
/** Le morceau entier, avec ses reprises. */
export const LONGEST_TUNE_SECONDS = 180;
/** Notes demandées pour transcrire un passage d'un enregistrement du dictaphone. */
const FEWEST_NOTES_IN_PASSAGE = 12;

/**
 * `samples` à 16 000 Hz ; `onProgress(part, message)`.
 * Rend `{ results, poolSize }`, ou `{ notes }` pour écrire une partition.
 */
export function analyze(samples, options, onProgress) {
  const { isTranscribing } = options;
  const longest = isTranscribing ? LONGEST_TUNE_SECONDS : LONGEST_SECONDS;
  const start = samples.subarray(0, longest * ANALYSIS_RATE);
  return isTranscribing
    ? listenToTune(start, onProgress)
    : analyzeSound(start, options, onProgress);
}

async function listenToTune(samples, onProgress) {
  const onListened = (part) => onProgress(part, "Analyse des notes…");
  const { notes } = await listenToNotes(samples, onListened);
  return { notes };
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
  const { isSession } = await listenToNotes(samples);
  const pool = await loadTunePool();
  const results = await findTunesInPool(
    samples,
    pool,
    // Le jeu lent n'est essayé que pour une personne seule : à plusieurs, il trompe la recherche.
    { rhythm, key, isSlow: !isSession },
    onProgress,
  );
  return { results, poolSize: pool.length };
}

/** Rend `[{ t: morceau, pct, shift }]`, du plus au moins ressemblant. */
export const findTunesInPool = (samples, pool, options, onProgress) =>
  findTunes(
    samples,
    (onPrepared) => prepareBase(pool, getPoolSignature(pool), onPrepared),
    options,
    onProgress,
  );

/**
 * Écart entre la partition d'un morceau déjà connu et ce qui est joué, comme `shift` dans
 * session/find.js. Rend `null` si trop peu de notes sont nettes.
 */
export async function findPlayedShift(samples, entry) {
  const [found] = await findTunes(samples, () => buildBase([entry]));
  return found ? found.shift : null;
}

/** Écrit en ABC un passage de session. Rend `null` si trop peu de notes sont nettes. */
export async function transcribePassage(samples) {
  const notes = findNotes(await trackPitch(raiseVolume(samples), { isSession: true }));
  return notes.length < FEWEST_NOTES_IN_PASSAGE ? null : writeAbc(notes);
}
