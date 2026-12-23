/**
 * Rogner : ne garder qu'une section de l'enregistrement, sans réencoder le son. Les liens vers les
 * morceaux suivent. L'ancien son est gardé dans `bak` tant que l'on peut annuler.
 */
import { getTunes, saveData } from "../../../shared/legacy.js";
import { copyData } from "../../../shared/lists.js";
import { createWavBlob } from "../../../shared/legacy-audio.js";
import { readFrameIndex } from "../audio/frames.js";
import { BYTES_PER_SAMPLE, readWavHeader } from "../audio/wav.js";
import { isAac, isMp3, isWav } from "../format.js";
import { forgetScan } from "../recognition/scan-store.js";
import { saveRecording, storeLocally } from "../storage/recordings.js";
import { removeRecordingFromTunes } from "../recognition/tune-links.js";

const SHORTEST_LINK_SECONDS = 1;

const roundTime = (seconds) => Math.round(seconds * 10) / 10;

/** `section` : `{ start, end }`, en secondes. Échoue si le format ne se coupe pas. */
export async function trimRecording(recording, section) {
  const { blob, duration } = await cutSound(recording, section);
  recording.bak = createBackup(recording);
  moveLinks(recording, section);
  Object.assign(recording, { blob, dur: roundTime(duration) });
  await saveNewSound(recording);
}

/** Rend `false` s'il n'y a rien à annuler. */
export async function undoTrim(recording) {
  const { bak: backup } = recording;
  if (!backup) return false;
  Object.assign(recording, { blob: backup.blob, dur: backup.dur });
  if (backup.links) recording.links = backup.links;
  else delete recording.links;
  removeRecordingFromTunes(recording.id);
  for (const { id, q: passages } of backup.recs || []) {
    const tune = getTunes().find((candidate) => candidate.id === id);
    if (tune) tune.recs = [...(tune.recs || []), ...passages];
  }
  saveData();
  delete recording.bak;
  await saveNewSound(recording);
  return true;
}

/** Libère la place de l'ancien son, quand on ne peut plus annuler. */
export async function forgetTrimBackup(recording) {
  if (!recording?.bak) return;
  delete recording.bak;
  await storeLocally(recording);
}

async function saveNewSound(recording) {
  delete recording.pk;
  delete recording.pkx;
  forgetScan(recording.id);
  await saveRecording(recording);
}

function createBackup({ id, blob, dur, links }) {
  const isHere = ({ d: recordingId }) => recordingId === id;
  const recs = getTunes()
    .filter(({ recs: passages }) => passages?.some(isHere))
    .map((tune) => ({ id: tune.id, q: tune.recs.filter(isHere) }));
  return { blob, dur, links: links ? copyData(links) : null, recs, at: Date.now() };
}

function cutSound(recording, section) {
  if (isWav(recording)) return cutWav(recording, section);
  if (isMp3(recording) || isAac(recording)) return cutFrames(recording, section);
  throw new Error("format");
}

/** Safari refuse de garder un morceau de fichier (`slice`) : il lui faut une copie du son. */
const copyBytes = (blob, start, end) => blob.slice(start, end).arrayBuffer();

async function cutWav({ blob }, { start, end }) {
  const { sampleRate, dataOffset } = await readWavHeader(blob);
  const toByte = (time) => dataOffset + Math.floor(time * sampleRate) * BYTES_PER_SAMPLE;
  const part = await copyBytes(blob, toByte(start), Math.min(blob.size, toByte(end)));
  const sampleCount = Math.floor(part.byteLength / BYTES_PER_SAMPLE);
  const cut = createWavBlob([part], sampleCount, sampleRate);
  return { blob: cut, duration: sampleCount / sampleRate };
}

async function cutFrames(recording, { start, end }) {
  const { sampleRate, samplesPerFrame, positions } = await readFrameIndex(recording);
  const frameDuration = samplesPerFrame / sampleRate;
  const first = Math.max(0, Math.floor(start / frameDuration));
  const last = Math.min(positions.length - 1, Math.ceil(end / frameDuration));
  const type = isMp3(recording) ? "audio/mpeg" : "audio/aac";
  const part = await copyBytes(recording.blob, positions[first], positions[last]);
  return {
    blob: new Blob([part], { type }),
    duration: (last - first) * frameDuration,
  };
}

/** Décale les passages reconnus ; ceux qui ne sont plus dans la section sont retirés. */
function moveLinks(recording, section) {
  if (recording.links) recording.links = movePassages(recording.links, section);
  for (const tune of getTunes()) {
    if (!tune.recs?.some(({ d: id }) => id === recording.id)) continue;
    const others = tune.recs.filter(({ d: id }) => id !== recording.id);
    const own = tune.recs.filter(({ d: id }) => id === recording.id);
    tune.recs = [...others, ...movePassages(own, section)];
    if (!tune.recs.length) delete tune.recs;
  }
  saveData();
}

export function movePassages(passages, { start, end }) {
  return passages
    .map((passage) => ({
      ...passage,
      a: roundTime(Math.max(passage.a, start) - start),
      b: roundTime(Math.min(passage.b, end) - start),
    }))
    .filter(({ a: from, b: to }) => to - from > SHORTEST_LINK_SECONDS);
}
