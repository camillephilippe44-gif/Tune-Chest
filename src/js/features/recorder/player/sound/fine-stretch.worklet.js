/**
 * Ralenti de meilleure qualité, en stéréo (vocodeur de phase) : chaque note est prolongée à sa place
 * dans le spectre, au lieu de recoller des morceaux de son. Plus lourd à calculer.
 *
 * Ajouté à la suite de time-stretch.worklet.js dans le même programme : même usage, mêmes messages.
 */
/* global TimeStretch, registerProcessor */
const FINE_WINDOW_SECONDS = 0.046;
const OVERLAP = 4;
/** Somme des fenêtres superposées (Hann au carré, quatre fois). */
const OVERLAP_GAIN = 1.5;
/** Part du son qui vient d'apparaître : au-delà, c'est une attaque, gardée telle quelle. */
const ATTACK = 0.42;
const PEAK_REACH = 2;
const TINY = 1e-12;

class FineStretch extends TimeStretch {
  load({ channels, length, rate }) {
    const size = 2 ** Math.round(Math.log2(rate * FINE_WINDOW_SECONDS));
    Object.assign(this, { channels, length, rate, size, hop: size / OVERLAP });
    this.memories = channels.map((_, index) => this.memories[index] || this.memories[0].slice());
    this.fft = createFourier(size);
    this.fade = Float32Array.from(
      { length: size },
      (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / size),
    );
    const createPair = () => ({ re: new Float32Array(size), im: new Float32Array(size) });
    /** Le son maintenant et un pas plus tôt ; les deux voies ; la dernière phase entendue. */
    Object.assign(this, { mix: createPair(), sound: createPair(), heard: createPair() });
    this.levels = new Float32Array(size / 2 + 1);
    this.pending = channels.map(() => new Float32Array(size));
    this.tails = channels.map(() => new Float32Array(this.hop));
    this.isAttack = false;
  }

  start(message) {
    const wasPlaying = this.isPlaying;
    super.start(message);
    const { hop, pending, tails } = this;
    tails.forEach((tail, index) => {
      if (wasPlaying) tail.set(pending[index].subarray(0, hop));
      else tail.fill(0);
      pending[index].fill(0);
    });
    this.nominal -= (this.size / 2) * this.getAdvance();
    this.isFirst = true;
    this.isJoined = false;
    // Les premières fenêtres ne servent qu'à remplir : le son part à pleine force.
    this.isFilling = true;
    for (let count = 0; count < OVERLAP; count++) this.addWindow();
    this.isFilling = false;
  }
  getAdvance() {
    return this.speed / this.pitch;
  }

  writeWindow() {
    if (this.isStopping || this.nominal >= this.length) {
      this.keepTail();
      this.finish();
      return;
    }
    this.addWindow();
  }
  /** Ce qui reste à entendre, en s'éteignant. */
  keepTail() {
    const { hop, pending, tails } = this;
    if (this.isEnding) return;
    tails.forEach((tail, channel) => {
      for (let index = 0; index < hop; index++) {
        tail[index] = pending[channel][index] * (1 - index / hop);
      }
    });
  }

  addWindow() {
    const position = Math.round(this.nominal);
    this.readSound(position - this.size / 2);
    this.turnPhases();
    this.fft(this.sound.im, this.sound.re);
    this.writeSound();
    this.moveForward();
  }

  readSound(start) {
    const { channels, size, hop, fade, mix, sound } = this;
    const [left, right] = channels;
    for (let index = 0; index < size; index++) {
      const now = start + index;
      const weight = fade[index];
      sound.re[index] = (left[now] || 0) * weight;
      sound.im[index] = right ? (right[now] || 0) * weight : 0;
      mix.re[index] = sound.re[index] + sound.im[index];
      const before = now - hop;
      mix.im[index] = ((left[before] || 0) + (right ? right[before] || 0 : 0)) * weight;
    }
    this.fft(mix.re, mix.im);
    this.fft(sound.re, sound.im);
  }

  /** Chaque note avance d'un pas depuis la dernière phase entendue ; ses voisines la suivent. */
  turnPhases() {
    const { size, levels, heard } = this;
    const spectrum = this.splitSpectrum();
    const isAttack = spectrum.novelty > ATTACK;
    const keepsPhases = this.isFirst || (isAttack && !this.isAttack);
    this.isAttack = isAttack;
    this.isFirst = false;
    const half = size / 2;
    let from = 0;
    let peak = findPeak(levels, 0);
    while (from <= half) {
      const next = findPeak(levels, peak + 1);
      const to = next > half ? half : findValley(levels, peak, next);
      const turn = keepsPhases ? NO_TURN : this.getTurn(peak);
      for (let bin = from; bin <= to; bin++) this.turn(bin, turn, heard);
      from = to + 1;
      peak = next;
    }
  }

  /** Sépare les deux sons calculés ensemble ; `novelty` : part du son qui vient d'apparaître. */
  splitSpectrum() {
    const { mix, size, levels } = this;
    const { re, im } = mix;
    let total = TINY;
    let added = 0;
    for (let bin = 0; bin <= size / 2; bin++) {
      const mirror = (size - bin) % size;
      const nowRe = (re[bin] + re[mirror]) / 2;
      const nowIm = (im[bin] - im[mirror]) / 2;
      const beforeRe = (im[bin] + im[mirror]) / 2;
      const beforeIm = (re[mirror] - re[bin]) / 2;
      re[bin] = nowRe;
      im[bin] = nowIm;
      if (mirror !== bin) {
        re[mirror] = beforeRe;
        im[mirror] = beforeIm;
      }
      const level = Math.hypot(nowRe, nowIm);
      levels[bin] = level;
      total += level;
      added += Math.max(0, level - Math.hypot(beforeRe, beforeIm));
    }
    return { novelty: added / total };
  }

  /** Rotation à appliquer à une note : phase entendue + avance naturelle − phase d'origine. */
  getTurn(bin) {
    const { mix, heard, size } = this;
    const mirror = (size - bin) % size;
    if (mirror === bin) return NO_TURN;
    // Avance naturelle − phase d'origine = − phase d'un pas plus tôt.
    const re = heard.re[bin] * mix.re[mirror] + heard.im[bin] * mix.im[mirror];
    const im = heard.im[bin] * mix.re[mirror] - heard.re[bin] * mix.im[mirror];
    const length = Math.hypot(re, im);
    return length > TINY ? { re: re / length, im: im / length } : NO_TURN;
  }

  turn(bin, { re, im }, heard) {
    const { sound, mix, size } = this;
    const mirror = (size - bin) % size;
    heard.re[bin] = mix.re[bin] * re - mix.im[bin] * im;
    heard.im[bin] = mix.re[bin] * im + mix.im[bin] * re;
    rotate(sound, bin, re, im);
    if (mirror !== bin) rotate(sound, mirror, re, -im);
  }

  writeSound() {
    const { size, hop, fade, sound, pending, memories, tails } = this;
    const gain = 1 / (size * OVERLAP_GAIN);
    pending.forEach((buffer, channel) => {
      const values = channel ? sound.im : sound.re;
      for (let index = 0; index < size; index++) {
        buffer[index] += values[index] * fade[index] * gain;
      }
      if (!this.isFilling) this.send(memories[channel], buffer, tails[channel]);
      buffer.copyWithin(0, hop);
      buffer.fill(0, size - hop);
    });
    if (this.isFilling) return;
    this.written += hop;
    this.isJoined = true;
  }
  /** Le premier passage après un déplacement se mélange à la fin de l'ancien. */
  send(memory, buffer, tail) {
    const { hop, written } = this;
    for (let index = 0; index < hop; index++) {
      const part = this.isJoined ? 1 : index / hop;
      memory[(written + index) % memory.length] = buffer[index] * part + tail[index] * (1 - part);
    }
  }
}

const NO_TURN = { re: 1, im: 0 };

function rotate(spectrum, bin, re, im) {
  const { re: real, im: imaginary } = spectrum;
  const value = real[bin];
  real[bin] = value * re - imaginary[bin] * im;
  imaginary[bin] = value * im + imaginary[bin] * re;
}

/** Prochaine note : plus forte que ses deux voisines de chaque côté. */
function findPeak(levels, from) {
  for (let bin = Math.max(from, PEAK_REACH); bin < levels.length - PEAK_REACH; bin++) {
    const level = levels[bin];
    const isPeak =
      level > levels[bin - 1] &&
      level > levels[bin - 2] &&
      level >= levels[bin + 1] &&
      level >= levels[bin + 2];
    if (isPeak) return bin;
  }
  return levels.length;
}
function findValley(levels, from, to) {
  let lowest = from;
  for (let bin = from; bin < to; bin++) if (levels[bin] < levels[lowest]) lowest = bin;
  return lowest;
}

/** Transformée de Fourier sur place. `fft(im, re)`, voies inversées, fait le calcul inverse. */
function createFourier(size) {
  const cosines = new Float32Array(size / 2);
  const sines = new Float32Array(size / 2);
  for (let index = 0; index < size / 2; index++) {
    cosines[index] = Math.cos((2 * Math.PI * index) / size);
    sines[index] = -Math.sin((2 * Math.PI * index) / size);
  }
  const bits = Math.log2(size);
  const order = Uint32Array.from({ length: size }, (_, index) => {
    let reversed = 0;
    for (let bit = 0; bit < bits; bit++) reversed |= ((index >> bit) & 1) << (bits - 1 - bit);
    return reversed;
  });
  return (re, im) => {
    for (let index = 0; index < size; index++) {
      const other = order[index];
      if (other <= index) continue;
      [re[index], re[other]] = [re[other], re[index]];
      [im[index], im[other]] = [im[other], im[index]];
    }
    for (let half = 1; half < size; half *= 2) {
      const step = size / (2 * half);
      for (let block = 0; block < size; block += 2 * half) {
        for (let index = 0; index < half; index++) {
          const low = block + index;
          const high = low + half;
          const cosine = cosines[index * step];
          const sine = sines[index * step];
          const real = re[high] * cosine - im[high] * sine;
          const imaginary = re[high] * sine + im[high] * cosine;
          re[high] = re[low] - real;
          im[high] = im[low] - imaginary;
          re[low] += real;
          im[low] += imaginary;
        }
      }
    }
  };
}

registerProcessor("fine-stretch", FineStretch);
