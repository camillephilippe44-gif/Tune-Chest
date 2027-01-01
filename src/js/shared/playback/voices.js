/** Fabrique le son de chaque note, accord ou battement. `time` et `duration` sont en secondes. */
import { CHORD_INSTRUMENT } from "./instruments.js";
import { getSampledNotes, playSample } from "./samples.js";
import { createGain, createWave, fillWithFadingNoise } from "./sound-graph.js";

const CHORD_HARMONICS = [0, 1, 0.55, 0.32, 0.2, 0.11, 0.06, 0.03, 0.015];
const CHORD_VOLUME = 2.2;
/** Le même, avec de vraies notes de guitare. */
const RECORDED_CHORD_VOLUME = 7.5;
const CLICK_HZ = { strong: 1100, weak: 1650 };
const DRUM_NOISE_SECONDS = 0.05;
/** Le son s'arrête après s'être éteint. */
const TAIL_SECONDS = 0.6;

const toFrequency = (pitch) => 440 * 2 ** ((pitch - 69) / 12);

export function playClick({ context, output }, strength, time) {
  const oscillator = context.createOscillator();
  oscillator.type = "square";
  oscillator.frequency.value = CLICK_HZ[strength];
  const volume = createGain(context, 1);
  volume.gain.setValueAtTime(0, time);
  volume.gain.linearRampToValueAtTime(0.22, time + 0.002);
  volume.gain.exponentialRampToValueAtTime(0.0005, time + 0.06);
  oscillator.connect(volume).connect(output);
  oscillator.start(time);
  oscillator.stop(time + 0.08);
}

/** `notes` : `[[hauteur, volume]]`. */
export function playChord(graph, notes, time, duration) {
  const recorded = graph.instrument.hasOwnChords ? null : getSampledNotes(CHORD_INSTRUMENT);
  if (recorded) {
    for (const [pitch, level] of notes) {
      playSample(graph, recorded, { pitch, level: level * RECORDED_CHORD_VOLUME, time, duration });
    }
    return;
  }
  const { context, direct, reverb } = graph;
  graph.chordWave ??= createWave(context, CHORD_HARMONICS);
  const decay = Math.min(0.9, Math.max(0.3, duration * 0.45));
  for (const [pitch, level] of notes) {
    const peak = level * CHORD_VOLUME;
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(graph.chordWave);
    oscillator.frequency.value = toFrequency(pitch);
    const volume = context.createGain();
    volume.gain.setValueAtTime(0, time);
    volume.gain.linearRampToValueAtTime(peak, time + 0.004);
    volume.gain.setTargetAtTime(peak * 0.28, time + 0.004, decay);
    volume.gain.setTargetAtTime(0, time + duration - 0.03, 0.05);
    oscillator.connect(volume);
    volume.connect(direct);
    volume.connect(reverb);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.4);
  }
}

export function playNote(graph, writtenPitch, time, duration) {
  const { context, instrument, input, wave, vibrato } = graph;
  const { fixedPitch, transposition = 0, pitchDrop, noise, scoop, decay } = instrument;
  const pitch = fixedPitch ?? writtenPitch + transposition;
  const recorded = getSampledNotes(graph.instrumentId);
  if (recorded) {
    const { recording: level, release } = instrument;
    playSample(graph, recorded, { pitch, level, time, duration, release });
    return;
  }
  const oscillator = context.createOscillator();
  oscillator.setPeriodicWave(wave);
  oscillator.frequency.value = toFrequency(pitch);
  vibrato?.connect(oscillator.detune);
  if (pitchDrop) {
    oscillator.detune.setValueAtTime(pitchDrop, time);
    oscillator.detune.exponentialRampToValueAtTime(1, time + 0.06);
  }
  if (scoop) {
    oscillator.detune.setValueAtTime(-scoop, time);
    oscillator.detune.linearRampToValueAtTime(0, time + 0.06);
  }
  if (noise) playDrumNoise(graph, time);
  const volume = context.createGain();
  if (decay) shapePluckedNote(volume.gain, instrument, { time, duration, decay: decay(pitch) });
  else shapeHeldNote(volume.gain, instrument, { time, duration });
  oscillator.connect(volume).connect(input);
  oscillator.start(time);
  oscillator.stop(time + duration + TAIL_SECONDS);
}

function shapePluckedNote(gain, { attack, peak }, { time, duration, decay }) {
  gain.setValueAtTime(0, time);
  gain.linearRampToValueAtTime(peak, time + attack);
  gain.setTargetAtTime(0.02, time + attack, decay);
  gain.setTargetAtTime(0, time + duration, 0.07);
}

function shapeHeldNote(gain, { attack, peak, release, overshoot = 1 }, { time, duration }) {
  const end = time + Math.max(attack, duration);
  gain.setValueAtTime(0, time);
  gain.linearRampToValueAtTime(peak * overshoot, time + attack);
  if (overshoot > 1) gain.setTargetAtTime(peak, time + attack, 0.07);
  gain.setValueAtTime(peak, end);
  gain.setTargetAtTime(0, end, release);
}

/** Bruit de la peau du bodhrán. */
function playDrumNoise(graph, time) {
  const { context, instrument, input } = graph;
  graph.drumNoise ??= createNoise(context);
  const source = context.createBufferSource();
  source.buffer = graph.drumNoise;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  filter.Q.value = 0.8;
  source.connect(filter).connect(createGain(context, instrument.noise)).connect(input);
  source.start(time);
}

function createNoise(context) {
  const length = Math.floor(context.sampleRate * DRUM_NOISE_SECONDS);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  fillWithFadingNoise(buffer.getChannelData(0), 3);
  return buffer;
}
