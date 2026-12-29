/**
 * Son ralenti ou transposé en direct : rapide (time-stretch.worklet.js) ou de meilleure qualité, en
 * stéréo et plus lourd (fine-stretch.worklet.js).
 */
import fineSource from "./fine-stretch.worklet.js";
import quickSource from "./time-stretch.worklet.js";

const OUTLINE_STEP = 8;
/** Silence ajouté à la fin : la dernière fenêtre peut dépasser. */
const MARGIN_SECONDS = 0.2;
/** Au-delà, la meilleure qualité reste en mono : deux voies prendraient trop de mémoire. */
const LONGEST_STEREO_SECONDS = 480;

/** Sorties audio où le calcul est installé : une promesse, qui donne `false` si c'est impossible. */
const installations = new WeakMap();

export function installStretching(context) {
  if (!installations.has(context)) installations.set(context, install(context));
  return installations.get(context);
}

async function install(context) {
  if (!context.audioWorklet) return false;
  const url = URL.createObjectURL(new Blob([quickSource, fineSource], { type: "text/javascript" }));
  try {
    await context.audioWorklet.addModule(url);
    return true;
  } catch (error) {
    console.warn("Lecture par l'élément audio", error);
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export class StretchedSource {
  /** `installStretching` doit avoir répondu `true`. `onEnded` : le morceau est fini. */
  constructor(context, buffer, { destination, isFine, onEnded }) {
    this.rate = buffer.sampleRate;
    this.run = 0;
    const channels = isFine ? listChannels(buffer) : [mixChannels(buffer)];
    this.node = new AudioWorkletNode(context, isFine ? "fine-stretch" : "time-stretch", {
      numberOfInputs: 0,
      outputChannelCount: [channels.length],
    });
    this.node.port.onmessage = ({ data }) => data.ended === this.run && onEnded();
    this.node.connect(destination);
    const sound = { type: "load", length: buffer.length, rate: this.rate };
    if (isFine) {
      const buffers = channels.map((samples) => samples.buffer);
      this.send({ ...sound, channels }, buffers);
      return;
    }
    const [samples] = channels;
    const outline = simplify(samples);
    this.send({ ...sound, samples, outline, outlineStep: OUTLINE_STEP }, [
      samples.buffer,
      outline.buffer,
    ]);
  }

  send(message, transferred = []) {
    this.node.port.postMessage(message, transferred);
  }
  /** `time` et `loop` sont en secondes du son d'origine. */
  start(time, { speed, pitch, loop }) {
    this.run += 1;
    const position = time * this.rate;
    this.send({
      type: "start",
      position,
      run: this.run,
      speed,
      pitch,
      loop: this.toSamples(loop),
    });
  }
  change({ speed, pitch }) {
    this.send({ type: "change", speed, pitch });
  }
  setLoop(loop) {
    this.send({ type: "setLoop", loop: this.toSamples(loop) });
  }
  stop() {
    this.send({ type: "stop" });
  }
  release() {
    this.send({ type: "release" });
    this.node.disconnect();
  }
  toSamples(loop) {
    return loop && { start: loop.start * this.rate, end: loop.end * this.rate };
  }
}

/** Copies des deux voies, ou d'une seule pour un son mono ou très long. */
function listChannels(buffer) {
  const isStereo = buffer.numberOfChannels === 2 && buffer.duration <= LONGEST_STEREO_SECONDS;
  return isStereo
    ? [0, 1].map((index) => buffer.getChannelData(index).slice())
    : [mixChannels(buffer)];
}

/** Toutes les voies ensemble : un instrument enregistré d'un seul côté reste audible. */
function mixChannels(buffer) {
  const mixed = new Float32Array(buffer.length + Math.ceil(buffer.sampleRate * MARGIN_SECONDS));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < samples.length; index++) {
      mixed[index] += samples[index] / buffer.numberOfChannels;
    }
  }
  return mixed;
}

function simplify(samples) {
  const outline = new Float32Array(Math.floor(samples.length / OUTLINE_STEP));
  for (let index = 0; index < outline.length; index++) {
    let sum = 0;
    for (let shift = 0; shift < OUTLINE_STEP; shift++) {
      sum += samples[index * OUTLINE_STEP + shift];
    }
    outline[index] = sum / OUTLINE_STEP;
  }
  return outline;
}
