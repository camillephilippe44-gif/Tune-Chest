/**
 * Ralenti et transposition pendant la lecture (méthode WSOLA) : le son est découpé en fenêtres qui
 * se chevauchent, chacune décalée un peu pour prolonger au mieux la précédente. Chaque fenêtre est
 * calculée juste avant d'être entendue : un réglage s'entend tout de suite. Tourne dans le fil audio.
 *
 * Messages reçus : `load`, `start`, `change`, `setLoop`, `stop`, `release`. Envoyé : `{ ended: run }`.
 */
/* global AudioWorkletProcessor, registerProcessor, sampleRate */
const WINDOW_SECONDS = 0.046;
/** Mémoire de sortie : une puissance de deux, plus longue que deux fenêtres. */
const MEMORY_SIZE = 16384;
const COMPARE_STEP = 4;
const OUTLINE_COMPARE_STEP = 2;

class TimeStretch extends AudioWorkletProcessor {
  constructor() {
    super();
    /** Une mémoire par voie ; ce ralenti n'en a qu'une. */
    this.memories = [new Float32Array(MEMORY_SIZE)];
    /** Échantillons écrits et lus dans la mémoire, depuis le début. */
    this.written = 0;
    this.read = 0;
    this.isPlaying = false;
    this.isStopping = false;
    this.isEnding = false;
    this.isReleased = false;
    this.speed = 1;
    this.pitch = 1;
    this.loop = null;
    this.port.onmessage = ({ data }) => this[data.type](data);
  }

  /** `samples` finit par du silence ; `outline` : le même son, simplifié `outlineStep` fois. */
  load({ samples, length, rate, outline, outlineStep }) {
    Object.assign(this, { samples, length, rate, outline, outlineStep });
    this.hop = Math.round((rate * WINDOW_SECONDS) / 2 / outlineStep) * outlineStep;
    this.fade = Float32Array.from(
      { length: 2 * this.hop },
      (_, index) => 0.5 - 0.5 * Math.cos((Math.PI * index) / this.hop),
    );
    /** Fin de la dernière fenêtre, à mélanger au début de la suivante. */
    this.tails = [new Float32Array(this.hop)];
  }
  start({ position, run, speed, pitch, loop }) {
    Object.assign(this, { nominal: position, run, speed, pitch, loop });
    this.previous = null;
    this.isStopping = false;
    this.isEnding = false;
    if (this.isPlaying) return;
    this.isPlaying = true;
    for (const tail of this.tails) tail.fill(0);
    this.read = this.written;
  }
  change({ speed, pitch }) {
    Object.assign(this, { speed, pitch });
  }
  setLoop({ loop }) {
    this.loop = loop;
  }
  stop() {
    this.isStopping = true;
  }
  release() {
    this.isReleased = true;
    this.samples = null;
    this.outline = null;
    this.channels = null;
  }

  process(_, [output]) {
    if (this.isReleased) return false;
    const step = this.isPlaying ? (this.pitch * this.rate) / sampleRate : 0;
    for (let index = 0; index < output[0].length; index++) {
      if (this.isPlaying && this.read + 3 > this.written) this.writeWindow();
      output.forEach((channel, number) => {
        channel[index] = this.isPlaying ? this.readSample(this.memories[number]) : 0;
      });
      this.read += step;
    }
    return true;
  }

  /** Courbe douce entre quatre échantillons : pas de grésillement quand le débit change. */
  readSample(memory) {
    const index = Math.floor(this.read);
    const part = this.read - index;
    const at = (shift) => memory[(index + shift + MEMORY_SIZE) % MEMORY_SIZE];
    const [before, from, to, after] = [at(-1), at(0), at(1), at(2)];
    const slope = (to - before) / 2;
    const curve = before - 2.5 * from + 2 * to - after / 2;
    const bend = (after - before) / 2 + 1.5 * (from - to);
    return ((bend * part + curve) * part + slope) * part + from;
  }

  writeWindow() {
    if (this.isStopping || this.nominal >= this.length) {
      this.finish();
      return;
    }
    const nominal = Math.round(this.nominal);
    const start = this.previous === null ? nominal : this.findBestStart(nominal);
    const { samples, fade, hop } = this;
    const [memory] = this.memories;
    const [tail] = this.tails;
    for (let index = 0; index < hop; index++) {
      const place = (this.written + index) % MEMORY_SIZE;
      memory[place] = tail[index] + samples[start + index] * fade[index];
      tail[index] = samples[start + hop + index] * fade[hop + index];
    }
    this.written += hop;
    this.previous = start;
    this.moveForward();
  }
  moveForward() {
    this.nominal += (this.hop * this.speed) / this.pitch;
    const { loop } = this;
    if (!loop || this.nominal < loop.end) return;
    this.nominal = loop.start + ((this.nominal - loop.end) % (loop.end - loop.start));
  }

  /** Laisse mourir la dernière fenêtre, puis se tait. */
  finish() {
    if (!this.isEnding) {
      this.isEnding = true;
      this.tails.forEach((tail, number) => {
        for (let index = 0; index < this.hop; index++) {
          this.memories[number][(this.written + index) % MEMORY_SIZE] = tail[index];
        }
        tail.fill(0);
      });
      this.written += this.hop;
      return;
    }
    this.isEnding = false;
    this.isPlaying = false;
    if (!this.isStopping) this.port.postMessage({ ended: this.run });
  }

  /** Début, autour de `nominal`, du passage qui ressemble le plus à la suite naturelle du son. */
  findBestStart(nominal) {
    const { outline, outlineStep, samples, hop } = this;
    const reference = this.previous + hop;
    const nearby = findBestShift(outline, {
      reference: Math.round(reference / outlineStep),
      nominal: Math.round(nominal / outlineStep),
      size: (2 * hop) / outlineStep,
      reach: Math.round(hop / 2 / outlineStep),
      step: OUTLINE_COMPARE_STEP,
    });
    const search = { reference, size: 2 * hop, reach: outlineStep, step: COMPARE_STEP };
    return findBestShift(samples, { ...search, nominal: nearby * outlineStep });
  }
}

function findBestShift(samples, { reference, nominal, size, reach, step }) {
  const last = samples.length - size;
  if (reference > last) return Math.min(nominal, last);
  let best = Math.max(0, Math.min(nominal, last));
  let bestScore = -Infinity;
  const end = Math.min(last, nominal + reach);
  for (let start = Math.max(0, nominal - reach); start <= end; start++) {
    let score = 0;
    for (let index = 0; index < size; index += step) {
      score += samples[reference + index] * samples[start + index];
    }
    if (score > bestScore) {
      bestScore = score;
      best = start;
    }
  }
  return best;
}

registerProcessor("time-stretch", TimeStretch);
