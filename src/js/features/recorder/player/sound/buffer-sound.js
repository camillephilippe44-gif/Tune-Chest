/**
 * Lecture depuis la mémoire : l'enregistrement est décodé une fois. Boucles exactes, déplacements
 * sans « sautes », ralenti et transposition de qualité, calculés d'avance.
 */
import { decodeAudio } from "../../audio/decode.js";
import { readFrameIndex } from "../../audio/frames.js";
import { speedUp, stretchTime } from "../../audio/stretch.js";
import { readWavHeader } from "../../audio/wav.js";
import { isAac, isMp3, isWav } from "../../format.js";
import { createContext, createOutput, rampGain, wakeUp } from "./output.js";

/** Au-delà d'un quart d'heure, le son décodé prendrait trop de mémoire. */
const MAX_SECONDS = 900;
const FADE_MS = 12;
const START_DELAY_SECONDS = 0.006;
const SHORTEST_LOOP_SECONDS = 0.05;
const DEFAULT_RATE = 22050;
const IMPORTED_RATE = 44100;

let output = null;
/** Dernier enregistrement chargé : revenir dessus est immédiat. */
let lastLoaded = null;

export const canBeBuffered = ({ dur }) => (dur || 0) <= MAX_SECONDS;

function getOutput() {
  if (!output || output.context.state === "closed") output = createOutput(createContext());
  return output;
}

/** À appeler pendant le toucher : sur iPhone, le son ne démarre qu'à la suite d'un geste. */
export function unlockBufferSound() {
  const { context } = getOutput();
  if (context.state !== "running") context.resume().catch(() => {});
}

const toKey = ({ id, blob, u: changedAt = 0 }) => `${id}|${blob.size}|${changedAt}`;
export const isBufferReady = (recording) => lastLoaded?.key === toKey(recording);

/** Rend un `BufferSound`, ou `null` si l'enregistrement est trop long ou illisible. */
export async function loadBufferSound(recording) {
  if (!canBeBuffered(recording)) return null;
  if (isBufferReady(recording)) return lastLoaded;
  pauseBufferSound();
  try {
    const sampleRate = await findSampleRate(recording);
    const buffer = await decodeAudio(await recording.blob.arrayBuffer(), [sampleRate]);
    lastLoaded = new BufferSound(buffer, toKey(recording));
    return lastLoaded;
  } catch (error) {
    console.warn("Lecture par l'élément audio", error);
    return null;
  }
}
export const pauseBufferSound = () => lastLoaded?.pause();

/** Libère la mémoire prise par le dernier enregistrement chargé. */
export function forgetBufferSound() {
  pauseBufferSound();
  lastLoaded = null;
}

async function findSampleRate(recording) {
  if (isWav(recording)) return (await readWavHeader(recording.blob)).sampleRate;
  if (isMp3(recording) || isAac(recording)) return (await readFrameIndex(recording)).sampleRate;
  return recording.imp ? IMPORTED_RATE : DEFAULT_RATE;
}

class BufferSound {
  constructor(buffer, key) {
    this.key = key;
    this.output = getOutput();
    this.buffer = buffer;
    this.samples = buffer.getChannelData(0);
    this.sampleRate = buffer.sampleRate;
    /** Son ralenti ou transposé ; `timeScale` : secondes d'origine par seconde de ce son. */
    this.processed = null;
    this.timeScale = 1;
    this.speed = 1;
    this.pitch = 1;
    this.preparation = 0;
    this.pausedAt = 0;
    this.isPaused = true;
    this.playing = null;
    this.loop = null;
    this.onStateChange = () => {};
    this.onPreparing = () => {};
  }

  get duration() {
    return this.buffer.duration;
  }
  get currentTime() {
    if (this.isPaused || !this.playing) return this.pausedAt;
    const { source, startedAt, offset } = this.playing;
    const elapsed = Math.max(0, this.output.context.currentTime - startedAt);
    let position = offset + elapsed;
    if (source.loop && position > source.loopEnd) {
      const length = source.loopEnd - source.loopStart;
      position = source.loopStart + ((position - source.loopStart) % length);
    }
    return Math.min(this.duration, position * this.timeScale);
  }
  set currentTime(time) {
    this.moveTo(Math.max(0, Math.min(this.duration, time)));
  }
  moveTo(time) {
    if (this.isPaused) this.pausedAt = time;
    else this.start(time);
  }

  wakeUp() {
    return wakeUp(this.output.context);
  }
  play() {
    if (!this.isPaused) return;
    this.isPaused = false;
    const isAtEnd = this.pausedAt >= this.duration - 0.01;
    this.start(isAtEnd ? this.loop?.start || 0 : this.pausedAt);
    this.onStateChange();
  }
  pause() {
    if (this.isPaused) return;
    this.pausedAt = this.currentTime;
    this.isPaused = true;
    this.stopSource();
    this.onStateChange();
  }

  start(time) {
    this.stopSource();
    const { context, input } = this.output;
    const source = context.createBufferSource();
    const fade = context.createGain();
    source.buffer = this.processed || this.buffer;
    fade.gain.value = 0;
    source.connect(fade);
    fade.connect(input);
    this.applyLoop(source);
    const startedAt = context.currentTime + START_DELAY_SECONDS;
    const offset = Math.min(source.buffer.duration - 0.001, time / this.timeScale);
    source.start(startedAt, offset);
    rampGain(fade, 1, FADE_MS, { currentTime: startedAt });
    this.playing = { source, fade, startedAt, offset };
    source.onended = () => this.finish(source);
  }
  stopSource() {
    if (!this.playing) return;
    const { source, fade } = this.playing;
    const { context } = this.output;
    this.playing = null;
    rampGain(fade, 0, FADE_MS, context);
    source.stop(context.currentTime + (FADE_MS + 3) / 1000);
  }
  finish(source) {
    if (this.playing?.source !== source || this.isPaused) return;
    this.playing = null;
    this.pausedAt = this.duration;
    this.isPaused = true;
    this.onStateChange();
  }

  setVolume(volume) {
    this.output.input.gain.value = volume;
  }

  /** `loop` : `{ start, end }`, ou `null`. */
  setLoop(loop) {
    const wanted = loop && loop.end > loop.start + SHORTEST_LOOP_SECONDS ? loop : null;
    if (wanted?.start === this.loop?.start && wanted?.end === this.loop?.end) return;
    this.loop = wanted && { ...wanted };
    if (!this.playing) return;
    const time = this.currentTime;
    const isOutside = wanted && (time < wanted.start || time > wanted.end);
    if (isOutside) this.start(wanted.start);
    else this.applyLoop(this.playing.source);
  }
  applyLoop(source) {
    source.loop = Boolean(this.loop);
    if (!this.loop) return;
    source.loopStart = this.loop.start / this.timeScale;
    source.loopEnd = this.loop.end / this.timeScale;
  }
  /** Rien à surveiller : la boucle est faite par la sortie audio. */
  update() {}

  /** `pitch` : rapport de fréquence. Le son garde l'ancien réglage pendant le calcul. */
  async setSpeed(speed, pitch) {
    const preparation = ++this.preparation; // Un calcul encore en cours ne servira plus.
    const isCurrent = () => preparation === this.preparation;
    if (speed === this.speed && pitch === this.pitch) {
      this.onPreparing(null);
      return;
    }
    if (speed === 1 && pitch === 1) {
      this.useProcessed(null, { speed, pitch });
      return;
    }
    this.onPreparing(0);
    const stretched = await stretchTime(this.samples, this.sampleRate, pitch / speed, (part) => {
      if (isCurrent()) this.onPreparing(part);
    });
    if (!isCurrent()) return;
    const samples = pitch === 1 ? stretched : speedUp(stretched, pitch);
    const length = Math.max(1, samples.length);
    const buffer = this.output.context.createBuffer(1, length, this.sampleRate);
    buffer.copyToChannel(samples, 0);
    this.useProcessed(buffer, { speed, pitch });
  }
  useProcessed(buffer, { speed, pitch }) {
    const time = this.currentTime;
    this.processed = buffer;
    this.timeScale = buffer ? speed : 1;
    Object.assign(this, { speed, pitch });
    this.moveTo(time);
    this.onPreparing(null);
  }
}
