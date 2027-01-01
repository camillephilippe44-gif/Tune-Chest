/**
 * Vraies notes des instruments (src/sounds/, préparées par tools/prepare_sounds.py). Un instrument
 * n'est téléchargé qu'à sa première écoute ; le service worker le garde ensuite sur l'appareil.
 */
import { createGain } from "./sound-graph.js";

const FOLDER = "sounds/";
/** À augmenter si les fichiers changent : les appareils gardent les anciens sinon. */
const VERSION = 1;
const SAMPLE_RATE = 44100;
/** Deux instruments en mémoire : celui de la mélodie, et la guitare des accords. */
const MAX_KEPT = 2;
const HEADER_LENGTH_BYTES = 4;

/** L'encodage MP3 ajoute un court silence : la note commence à cette part de son volume. */
const START_LEVEL = 0.08;
const START_MARGIN_SECONDS = 0.002;
/** Un son tenu se répète entre ces deux moments, en fondu, tant que dure la note. */
const LOOP_START_SECONDS = 0.6;
const LOOP_MARGIN_SECONDS = 0.05;
const LOOP_FADE_SECONDS = 0.2;

const ATTACK_SECONDS = 0.004;
const DEFAULT_RELEASE = 0.07;
const TAIL_SECONDS = 0.6;

/** `{ notes }` par instrument : `null` tant que le téléchargement n'est pas fini. */
const sounds = new Map();

export const getSampledNotes = (id) => sounds.get(id)?.notes || null;

/** Se termine toujours : sans réseau, l'appli joue ses propres sons et réessaiera. */
export function loadSamples(id) {
  const known = sounds.get(id);
  // Le dernier demandé passe en fin de liste : le plus ancien est oublié en premier.
  sounds.delete(id);
  const sound = known || { notes: null };
  sounds.set(id, sound);
  sound.loading ??= readSamples(id).then(
    (notes) => {
      sound.notes = notes;
    },
    (error) => {
      console.warn("Son d’instrument non chargé", error);
      sounds.delete(id);
    },
  );
  for (const old of [...sounds.keys()].slice(0, -MAX_KEPT)) sounds.delete(old);
  return sound.loading;
}

async function readSamples(id) {
  const response = await fetch(`${FOLDER}${id}.bin?v=${VERSION}`);
  if (!response.ok) throw new Error(`Réponse ${response.status}`);
  const { isHeld, seconds, files } = readSoundFile(await response.arrayBuffer());
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  return Promise.all(
    files.map(async ({ pitch, mp3 }) => {
      const buffer = await context.decodeAudioData(mp3);
      const start = findStart(buffer);
      const loop = isHeld ? createLoop(buffer, start, seconds) : null;
      return { pitch, buffer, start, loop };
    }),
  );
}

/** `{ isHeld, seconds, files: [{ pitch, mp3 }] }` */
export function readSoundFile(data) {
  const headerLength = new DataView(data).getUint32(0, true);
  const first = HEADER_LENGTH_BYTES + headerLength;
  const header = new Uint8Array(data, HEADER_LENGTH_BYTES, headerLength);
  const { notes, ...sound } = JSON.parse(new TextDecoder().decode(header));
  const files = notes.map(([pitch, place, length]) => ({
    pitch,
    mp3: data.slice(first + place, first + place + length),
  }));
  return { ...sound, files };
}

/** Début de la note, en secondes. */
export function findStart(buffer) {
  const samples = buffer.getChannelData(0);
  const peak = samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0);
  const first = samples.findIndex((sample) => Math.abs(sample) > peak * START_LEVEL);
  return Math.max(0, first / buffer.sampleRate - START_MARGIN_SECONDS);
}

/** Mélange la fin de la boucle à ce qui précède son début : la reprise ne s'entend pas. */
export function createLoop(buffer, noteStart, seconds) {
  const { sampleRate } = buffer;
  const samples = buffer.getChannelData(0);
  const start = Math.round((noteStart + LOOP_START_SECONDS) * sampleRate);
  const end = Math.round((noteStart + seconds - LOOP_MARGIN_SECONDS) * sampleRate);
  const length = Math.round(LOOP_FADE_SECONDS * sampleRate);
  for (let index = 0; index < length; index++) {
    const angle = (index / length) * (Math.PI / 2);
    const place = end - length + index;
    const before = samples[start - length + index];
    samples[place] = samples[place] * Math.cos(angle) + before * Math.sin(angle);
  }
  return { start: start / sampleRate, end: end / sampleRate };
}

/** La note enregistrée la plus proche ; à peine accélérée ou ralentie, elle donne les autres. */
export const findNearestNote = (notes, pitch) =>
  notes.reduce((best, note) =>
    Math.abs(note.pitch - pitch) < Math.abs(best.pitch - pitch) ? note : best,
  );

/** `time`, `duration` et `release` en secondes. */
export function playSample(graph, notes, { pitch, level, time, duration, release }) {
  const { context, direct, reverb } = graph;
  const note = findNearestNote(notes, pitch);
  const source = context.createBufferSource();
  source.buffer = note.buffer;
  source.playbackRate.value = 2 ** ((pitch - note.pitch) / 12);
  if (note.loop) {
    source.loop = true;
    source.loopStart = note.loop.start;
    source.loopEnd = note.loop.end;
  }
  const volume = createGain(context, 0);
  volume.gain.setValueAtTime(0, time);
  volume.gain.linearRampToValueAtTime(level, time + ATTACK_SECONDS);
  volume.gain.setValueAtTime(level, time + duration);
  volume.gain.setTargetAtTime(0, time + duration, release || DEFAULT_RELEASE);
  source.connect(volume);
  volume.connect(direct);
  volume.connect(reverb);
  source.start(time, note.start);
  source.stop(time + duration + TAIL_SECONDS);
}
