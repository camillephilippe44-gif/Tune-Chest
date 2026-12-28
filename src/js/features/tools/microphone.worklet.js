/**
 * Lecture du micro dans le fil du son : même si l'écran est occupé, aucun bloc n'est perdu, ils
 * attendent leur tour. Envoie des blocs de 4096 échantillons.
 */
/* global registerProcessor, AudioWorkletProcessor */
const BLOCK_SIZE = 4096;

class MicrophoneReader extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(BLOCK_SIZE);
    this.filled = 0;
  }

  process([input]) {
    const samples = input[0];
    if (!samples) return true;
    this.block.set(samples, this.filled);
    this.filled += samples.length;
    if (this.filled < BLOCK_SIZE) return true;
    this.port.postMessage(this.block, [this.block.buffer]);
    this.block = new Float32Array(BLOCK_SIZE);
    this.filled = 0;
    return true;
  }
}

registerProcessor("microphone-reader", MicrophoneReader);
