/**
 * Lecture depuis la mémoire : l'enregistrement est décodé une fois. Boucles exactes, déplacements
 * sans « sautes ». Ralenti ou transposé, il passe par stretched-source.js, en direct.
 */
import { decodeAudio } from "../../audio/decode.js";
import { readFrameIndex } from "../../audio/frames.js";
import { readWavHeader } from "../../audio/wav.js";
import { isAac, isMp3, isWav } from "../../format.js";
import { createContext, createOutput, rampGain, wakeUp } from "../../../../shared/audio/output.js";
import { installStretching, StretchedSource } from "./stretched-source.js";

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

/** Rend un `BufferSound`, ou `null` : enregistrement trop long, illisible, ou vieux navigateur. */
export async function loadBufferSound(recording) {
  if (!canBeBuffered(recording)) return null;
  if (isBufferReady(recording)) return lastLoaded;
  forgetBufferSound();
  if (!(await installStretching(getOutput().context))) return null;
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
  lastLoaded?.release();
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
    this.speed = 1;
    this.pitch = 1;
    this.pausedAt = 0;
    this.isPaused = true;
    /** Lecture en cours : `{ startedAt, offset, rate, isStretched, setLoop, stop }`. */
    this.playing = null;
    this.stretched = null;
    this.isFine = false;
    this.loop = null;
    this.onStateChange = () => {};
  }

  get duration() {
    return this.buffer.duration;
  }
  get currentTime() {
    if (this.isPaused || !this.playing) return this.pausedAt;
    const { startedAt, offset, rate } = this.playing;
    const elapsed = Math.max(0, this.output.context.currentTime - startedAt);
    let time = offset + elapsed * rate;
    if (this.loop && time > this.loop.end) {
      const { start, end } = this.loop;
      time = start + ((time - start) % (end - start));
    }
    return Math.min(this.duration, time);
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
    this.stopPlaying();
    this.onStateChange();
  }

  start(time) {
    this.stopPlaying();
    this.playing = this.isChanged() ? this.startStretched(time) : this.startOriginal(time);
  }
  isChanged() {
    return this.speed !== 1 || this.pitch !== 1;
  }
  startOriginal(time) {
    const { context, input } = this.output;
    const source = context.createBufferSource();
    const fade = context.createGain();
    source.buffer = this.buffer;
    fade.gain.value = 0;
    source.connect(fade);
    fade.connect(input);
    const startedAt = context.currentTime + START_DELAY_SECONDS;
    const offset = Math.min(this.duration - 0.001, time);
    const setLoop = (loop) => {
      source.loop = Boolean(loop);
      if (loop) Object.assign(source, { loopStart: loop.start, loopEnd: loop.end });
    };
    const stop = () => {
      rampGain(fade, 0, FADE_MS, context);
      source.stop(context.currentTime + (FADE_MS + 3) / 1000);
    };
    setLoop(this.loop);
    source.start(startedAt, offset);
    rampGain(fade, 1, FADE_MS, { currentTime: startedAt });
    const playing = { startedAt, offset, rate: 1, isStretched: false, setLoop, stop };
    source.onended = () => this.playing === playing && this.finish();
    return playing;
  }
  startStretched(time) {
    const { context, input } = this.output;
    const { isFine, speed, pitch, loop } = this;
    this.stretched ??= new StretchedSource(context, this.buffer, {
      destination: input,
      isFine,
      onEnded: () => this.finish(),
    });
    const { stretched } = this;
    stretched.start(time, { speed, pitch, loop });
    return {
      startedAt: context.currentTime,
      offset: time,
      rate: speed,
      isStretched: true,
      setLoop: (newLoop) => stretched.setLoop(newLoop),
      stop: () => stretched.stop(),
    };
  }
  stopPlaying() {
    this.playing?.stop();
    this.playing = null;
  }
  finish() {
    if (!this.playing || this.isPaused) return;
    this.playing = null;
    this.pausedAt = this.duration;
    this.isPaused = true;
    this.onStateChange();
  }
  /** Libère la copie du son faite pour le ralenti ; elle se refait au besoin. */
  release() {
    this.stretched?.release();
    this.stretched = null;
  }

  setVolume(volume) {
    this.output.input.gain.value = volume;
  }

  /** `loop` : `{ start, end }`, ou `null`. */
  setLoop(loop) {
    const wanted = loop && loop.end > loop.start + SHORTEST_LOOP_SECONDS ? loop : null;
    if (wanted?.start === this.loop?.start && wanted?.end === this.loop?.end) return;
    const time = this.currentTime;
    this.loop = wanted && { ...wanted };
    if (!this.playing) return;
    const isOutside = wanted && (time < wanted.start || time > wanted.end);
    if (isOutside) {
      this.start(wanted.start);
      return;
    }
    this.playing.setLoop(this.loop);
    this.countFrom(time);
  }
  /** Rien à surveiller : la boucle est faite par la sortie audio. */
  update() {}

  /** `pitch` : rapport de fréquence. S'entend tout de suite, sans quitter sa place. */
  setSpeed(speed, pitch) {
    if (speed === this.speed && pitch === this.pitch) return;
    const time = this.currentTime;
    Object.assign(this, { speed, pitch });
    if (!this.playing) return;
    if (this.playing.isStretched && this.isChanged()) {
      this.stretched.change({ speed, pitch });
      this.countFrom(time);
      this.playing.rate = speed;
    } else this.start(time);
  }
  /** Ralenti de meilleure qualité, ou rapide ; change en route, sans quitter sa place. */
  setFine(isFine) {
    if (isFine === this.isFine) return;
    const time = this.currentTime;
    this.isFine = isFine;
    const isHeard = Boolean(this.playing?.isStretched);
    if (isHeard) this.stopPlaying();
    this.release();
    if (isHeard) this.start(time);
  }
  countFrom(time) {
    Object.assign(this.playing, { offset: time, startedAt: this.output.context.currentTime });
  }
}
