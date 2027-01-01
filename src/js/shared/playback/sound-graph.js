/** Chemin du son : instrument → timbre → réverbération → volume général → limiteur → haut-parleur. */
import { getInstrument, getInstrumentId } from "./settings.js";

/** Avance du son, en secondes : une tablette lente a le temps de le calculer sans grésiller. */
const LATENCY_SECONDS = 0.1;
/** Écho court et sur une seule voie : c'est ce que l'appareil a le plus de mal à calculer. */
const REVERB_SECONDS = 1.4;
const REVERB_LEVEL = 0.14;
const DIRECT_LEVEL = 0.9;
const DEFAULT_FORMANT = [1000, 1, 0];
const DEFAULT_LOWPASS = 3200;
const VIBRATO_HZ = 5.3;
const FADE_OUT_SECONDS = 0.07;
const CLOSE_DELAY_MS = 110;

export function createSoundGraph() {
  const context = new (window.AudioContext || window.webkitAudioContext)({
    latencyHint: LATENCY_SECONDS,
  });
  resumeQuietly(context);
  const instrument = getInstrument();
  const output = createGain(context, 1);
  const direct = createGain(context, DIRECT_LEVEL);
  const reverb = createReverb(context);
  const wet = createGain(context, REVERB_LEVEL);
  const lowpass = context.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = instrument.lowpass || DEFAULT_LOWPASS;
  const input = context.createGain();
  input.connect(createFormant(context, instrument.formant)).connect(lowpass);
  lowpass.connect(direct);
  lowpass.connect(reverb).connect(wet);
  output.connect(createLimiter(context)).connect(context.destination);
  direct.connect(output);
  wet.connect(output);
  const wave = createWave(context, instrument.harmonics);
  const vibrato = instrument.vibrato ? createVibrato(context, instrument.vibrato) : null;
  const instrumentId = getInstrumentId();
  return { context, instrumentId, instrument, input, direct, reverb, output, wave, vibrato };
}

export function createGain(context, level) {
  const gain = context.createGain();
  gain.gain.value = level;
  return gain;
}

export const createWave = (context, harmonics) =>
  context.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));

function createFormant(context, [frequency, width, gain] = DEFAULT_FORMANT) {
  const filter = context.createBiquadFilter();
  filter.type = "peaking";
  filter.frequency.value = frequency;
  filter.Q.value = width;
  filter.gain.value = gain;
  return filter;
}

/** Écho d'une pièce, fabriqué avec un bruit qui s'éteint. */
function createReverb(context) {
  const length = Math.floor(context.sampleRate * REVERB_SECONDS);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  fillWithFadingNoise(buffer.getChannelData(0), 2.5);
  const reverb = context.createConvolver();
  reverb.buffer = buffer;
  return reverb;
}

export function fillWithFadingNoise(samples, speed) {
  for (let index = 0; index < samples.length; index++) {
    samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** speed;
  }
}

/** Retient les sons trop forts : plusieurs notes ensemble ne saturent plus. */
function createLimiter(context) {
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.1;
  return limiter;
}

function createVibrato(context, depth) {
  const oscillator = context.createOscillator();
  oscillator.frequency.value = VIBRATO_HZ;
  const gain = createGain(context, depth);
  oscillator.connect(gain);
  oscillator.start();
  return gain;
}

/** L'iPhone peut refuser le son, ou l'interrompre pendant un appel. */
export function resumeQuietly(context) {
  try {
    context.resume()?.catch(() => {});
  } catch (error) {
    console.warn("Son refusé", error);
  }
}

/** Éteint le son en douceur, puis le ferme. */
export function closeSoundGraph({ context, output }) {
  const close = () => {
    output.disconnect();
    context.close().catch(() => {});
  };
  if (context.state !== "running") {
    close();
    return;
  }
  const now = context.currentTime;
  output.gain.cancelScheduledValues(now);
  output.gain.setValueAtTime(output.gain.value, now);
  output.gain.linearRampToValueAtTime(0, now + FADE_OUT_SECONDS);
  setTimeout(close, CLOSE_DELAY_MS);
}
