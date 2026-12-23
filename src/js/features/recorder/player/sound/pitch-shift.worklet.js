/**
 * Transposition pendant la lecture : le son passe dans une mémoire tournante, lue plus ou moins vite
 * par deux têtes qui se relaient en fondu. Tourne dans le fil audio du navigateur.
 */
/* global AudioWorkletProcessor, registerProcessor, sampleRate */
const MEMORY_SIZE = 16384;
const WINDOW_SECONDS = 0.05;
const UNCHANGED = 1e-4;

class PitchShift extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "ratio", defaultValue: 1, minValue: 0.25, maxValue: 4 }];
  }

  constructor() {
    super();
    this.memory = new Float32Array(MEMORY_SIZE);
    this.writeIndex = 0;
    this.windowSize = Math.round(sampleRate * WINDOW_SECONDS);
    this.phase = 0;
  }

  /** Son écrit il y a `delay` échantillons. */
  read(delay) {
    const position = (this.writeIndex - 1 - delay + 2 * MEMORY_SIZE) % MEMORY_SIZE;
    const index = Math.floor(position);
    const before = this.memory[index];
    const after = this.memory[(index + 1) % MEMORY_SIZE];
    return before + (after - before) * (position - index);
  }

  shift(ratio) {
    this.phase = (this.phase + (1 - ratio) / this.windowSize + 1) % 1;
    const readHead = (phase) => this.read(phase * this.windowSize) * Math.sin(Math.PI * phase) ** 2;
    return readHead(this.phase) + readHead((this.phase + 0.5) % 1);
  }

  process([input], [output], { ratio: [ratio] }) {
    const samples = input[0];
    for (let index = 0; index < output[0].length; index++) {
      const sample = samples ? samples[index] : 0;
      this.memory[this.writeIndex] = sample;
      const shifted = Math.abs(ratio - 1) > UNCHANGED ? this.shift(ratio) : sample;
      for (const channel of output) channel[index] = shifted;
      this.writeIndex = (this.writeIndex + 1) % MEMORY_SIZE;
    }
    return true;
  }
}

registerProcessor("pitch-shift", PitchShift);
