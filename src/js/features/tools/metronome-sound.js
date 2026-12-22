/** Son du métronome : fabrique chaque clic, du « toc » de bois au claquement aigu. */
import { getGain, getTimbre } from "./metronome-settings.js";
import { STRONG } from "./tempo.js";

const SILENCE = 0.0008;
const NOISE_SECONDS = 0.12;
const CURVE_POINTS = 1025;

/** Rend `{ click(moment, accent), updateVolume() }` pour un contexte audio. */
export function createClicker(context) {
  const output = createOutput(context);
  const noise = createNoise(context);

  /** Fait sonner `source`, d'un coup puis en s'éteignant. */
  function strike(source, { time, level, duration, attack = 0.0015, tail = 0.02, through }) {
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + attack);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
    if (through) source.connect(through).connect(envelope);
    else source.connect(envelope);
    envelope.connect(output.input);
    source.start(time);
    source.stop(time + duration + tail);
  }

  function createOscillator(type, frequency) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    return oscillator;
  }
  function createNoiseSource() {
    const source = context.createBufferSource();
    source.buffer = noise;
    return source;
  }
  function createFilter(type, frequency, sharpness = 1) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = sharpness;
    return filter;
  }

  function playWood(time, frequency, level) {
    strike(createNoiseSource(), {
      time,
      level: level * 2.4,
      duration: 0.045,
      attack: 0.001,
      through: createFilter("bandpass", frequency * 0.55, 9),
    });
    const body = createOscillator("sine", frequency * 0.6);
    body.frequency.setValueAtTime(frequency * 0.6, time);
    body.frequency.exponentialRampToValueAtTime(frequency * 0.4, time + 0.03);
    strike(body, { time, level: level * 0.35, duration: 0.03 });
  }

  function playClick(time, frequency, level) {
    strike(createOscillator("sine", frequency), { time, level, duration: 0.075 });
    strike(createOscillator("triangle", frequency * 2), {
      time,
      level: level * 0.35,
      duration: 0.075,
    });
  }

  function playSharp(time, frequency, level) {
    strike(createOscillator("square", frequency * 1.2), {
      time,
      level: level * 0.8,
      duration: 0.07,
      attack: 0.0005,
    });
    strike(createNoiseSource(), {
      time,
      level: level * 1.4,
      duration: 0.02,
      attack: 0.0003,
      through: createFilter("highpass", 3500),
    });
  }

  return {
    updateVolume: output.updateVolume,
    click(time, accent) {
      output.updateVolume();
      const isStrong = accent === STRONG;
      const frequency = isStrong ? 1760 : 1100;
      const level = isStrong ? 0.9 : 0.6;
      const timbre = getTimbre() / 100;
      const mix = [
        [playWood, 1 - timbre * 2],
        [playClick, 1 - Math.abs(timbre - 0.5) * 2],
        [playSharp, timbre * 2 - 1],
      ];
      for (const [play, share] of mix) {
        if (share > 0.01) play(time, frequency, level * share);
      }
    },
  };
}

/** Volume, puis compression et saturation douce : le clic perce sans grésiller. */
function createOutput(context) {
  const volume = context.createGain();
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 6;
  compressor.ratio.value = 20;
  compressor.attack.value = 0.0005;
  compressor.release.value = 0.06;
  const boost = context.createGain();
  boost.gain.value = 2.2;
  const saturation = context.createWaveShaper();
  saturation.curve = Float32Array.from({ length: CURVE_POINTS }, (_, index) => {
    const input = (2 * index) / (CURVE_POINTS - 1) - 1;
    return (Math.tanh(1.6 * input) / Math.tanh(1.6)) * 0.98;
  });
  volume.connect(compressor).connect(boost).connect(saturation).connect(context.destination);
  return {
    input: volume,
    updateVolume() {
      volume.gain.value = getGain();
    },
  };
}

function createNoise(context) {
  const length = Math.round(context.sampleRate * NOISE_SECONDS);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) samples[index] = Math.random() * 2 - 1;
  return buffer;
}
