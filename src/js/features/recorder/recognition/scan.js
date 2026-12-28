/**
 * Reconnaissance des morceaux d'une session, en tâche de fond et un enregistrement à la fois.
 * L'avancement est gardé : elle reprend où elle en était après une fermeture de l'appli.
 */
import { findTunesInAudio, isDatabaseEmpty } from "../../../bridges/recorder.js";
import { loadMelodyPool } from "../../../bridges/search.js";
import { toast } from "../../../bridges/common.js";
import { pause } from "../audio/pause.js";
import { forgetDecodedAudio, readSamples, toAnalysisRate } from "../audio/samples.js";
import { findRecording } from "../storage/recordings.js";
import { getPlayedKey } from "./played-key.js";
import { DONE, FAILED, forgetScan, getScan, PAUSED, RUNNING, saveScan } from "./scan-store.js";
import { countRecognized, createTracks, createWindows, findPassages } from "./segments.js";

const LEVEL_STEP_SECONDS = 30;
const LEVEL_SAMPLE_STEP = 4;
const REST_MS = 30;
const NEXT_MS = 200;
const MAX_CANDIDATES = 3;
/** Ressemblance demandée : la première proposition, puis les suivantes. */
const LOWEST_PERCENT = 33;
const LOWEST_OTHER_PERCENT = 20;

let runningId = null;
let stopRequest = null;
let onProgress = () => {};
let onEnd = () => {};
const queue = [];

/** `progress(id, part)` pendant le calcul, `end()` quand une reconnaissance se termine. */
export function onScanChange({ progress, end }) {
  onProgress = progress;
  onEnd = end;
}

export const isScanning = (id) => runningId === id || queue.includes(id);
export function stopScan(id) {
  if (runningId === id) stopRequest = id;
}

/** `restarts` : recommence depuis le début. */
export async function scanRecording(id, { restarts = false } = {}) {
  if (runningId) {
    if (!queue.includes(id)) queue.push(id);
    return;
  }
  runningId = id;
  try {
    await runScan(id, restarts);
  } catch (error) {
    console.error("Reconnaissance interrompue", error);
    saveScan(id, { ...getScan(id), st: FAILED, err: String(error?.message || error) });
  } finally {
    runningId = null;
    forgetDecodedAudio();
    onEnd();
    const next = queue.shift();
    if (next) setTimeout(() => scanRecording(next), NEXT_MS);
  }
}

async function runScan(id, restarts) {
  const recording = await findRecording(id);
  if (!recording) return;
  const known = getScan(id);
  const canContinue = known && !restarts && known.st !== FAILED;
  const scan = canContinue ? known : { st: RUNNING, p: 0, at: Date.now() };
  if (!scan.segs) {
    scan.segs = findPassages(await readLevels(recording));
    scan.w = createWindows(scan.segs);
    saveScan(id, scan);
  }
  if (await isDatabaseEmpty()) scan.small = 1;

  const isComplete = await recognizeWindows(recording, scan);
  if (!isComplete) {
    // Arrêtée parce que l'enregistrement est supprimé : il ne faut rien en garder.
    if (await findRecording(id)) saveScan(id, { ...scan, st: PAUSED });
    else forgetScan(id);
    return;
  }
  scan.items = createTracks(scan.segs, scan.w);
  saveScan(id, Object.assign(scan, { st: DONE, p: 1 }));
  announce(recording.name, countRecognized(scan.items));
}

/** Volume de chaque seconde. */
async function readLevels(recording) {
  const levels = [];
  for (let start = 0; start < (recording.dur || 0); start += LEVEL_STEP_SECONDS) {
    const end = Math.min(recording.dur, start + LEVEL_STEP_SECONDS);
    const { samples, sampleRate } = await readSamples(recording, start, end);
    const second = Math.floor(sampleRate);
    for (let from = 0; from < samples.length; from += second) {
      levels.push(measureLevel(samples.subarray(from, from + second)));
    }
    await pause();
  }
  return levels;
}

function measureLevel(samples) {
  let energy = 0;
  for (let index = 0; index < samples.length; index += LEVEL_SAMPLE_STEP) {
    energy += samples[index] ** 2;
  }
  return Math.sqrt(energy / Math.max(1, samples.length / LEVEL_SAMPLE_STEP));
}

/** Rend `false` si la personne a arrêté la reconnaissance. */
async function recognizeWindows(recording, scan) {
  const pool = await loadMelodyPool();
  scan.pn = pool.length;
  for (const [index, passage] of scan.w.entries()) {
    if (passage.c) continue;
    if (stopRequest === recording.id) {
      stopRequest = null;
      return false;
    }
    passage.c = await recognize(recording, passage, pool);
    scan.p = (index + 1) / scan.w.length;
    saveScan(recording.id, scan);
    onProgress(recording.id, scan.p);
    await pause(REST_MS);
  }
  return true;
}

async function recognize(recording, { a: from, b: to }, pool) {
  try {
    const samples = toAnalysisRate(await readSamples(recording, from, to));
    const results = await findTunesInAudio(samples, pool);
    return results
      .filter(({ pct }, index) => pct >= (index ? LOWEST_OTHER_PERCENT : LOWEST_PERCENT))
      .slice(0, MAX_CANDIDATES)
      .map(({ t: tune, pct, shift }) => ({
        k: tune.k,
        title: tune.title,
        p: Math.round(pct),
        h: getPlayedKey(tune.key, shift),
      }));
  } catch (error) {
    console.warn("Passage illisible", error);
    return [];
  }
}

const plural = (count, ending = "s") => (count > 1 ? ending : "");

function announce(name, count) {
  const result = count
    ? `${count} morceau${plural(count, "x")} reconnu${plural(count)} · à vérifier`
    : "Aucun morceau reconnu avec certitude";
  toast(`🎙 ${name}`, result);
}
