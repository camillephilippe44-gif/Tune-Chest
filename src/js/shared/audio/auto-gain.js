/**
 * Volume automatique : certains téléphones captent la musique très faiblement. Calcul pur, testé
 * par tests/unit/auto-gain.test.mjs.
 */
const TARGET_PEAK = 0.7;
export const MAX_GAIN = 32;
/** Au-delà, le son est arrondi au lieu d'être coupé net. */
const LIMITER_START = 0.85;

/** Un choc (doigt sur le téléphone, porte) dépasse de loin le reste : il ne compte pas. */
const SHOCK_RATIO = 4;
const USUAL_RANK = 0.9;
const BLOCK_SIZE = 2048;

const LISTENING_SECONDS = 4;
const [FAST_RISE, SLOW_RISE] = [12, 1.5];
/** Le plus fort entendu s'oublie de moitié en vingt secondes de musique. */
const FORGET_SECONDS = 20;
/** Bien plus faible que la musique : une pause, où le souffle ne doit pas monter. */
const PAUSE_SHARE = 0.12;
const LOWEST_PEAK = 0.0015;

const toGain = (peak) => Math.max(1, Math.min(MAX_GAIN, TARGET_PEAK / peak));

export function limit(value) {
  const level = Math.abs(value);
  if (level <= LIMITER_START) return value;
  const room = 1 - LIMITER_START;
  return Math.sign(value) * (LIMITER_START + room * Math.tanh((level - LIMITER_START) / room));
}

function findPeak(samples, start = 0, end = samples.length) {
  let peak = 0;
  for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak;
}

/** Son déjà enregistré : même gain du début à la fin. Rend `samples` s'il est assez fort. */
export function raiseVolume(samples) {
  const peaks = [];
  for (let start = 0; start < samples.length; start += BLOCK_SIZE) {
    peaks.push(findPeak(samples, start, Math.min(samples.length, start + BLOCK_SIZE)));
  }
  peaks.sort((a, b) => a - b);
  const usual = peaks[Math.floor(peaks.length * USUAL_RANK)] || 0;
  const loudest = peaks.filter((peak) => peak <= usual * SHOCK_RATIO).pop();
  const gain = loudest ? toGain(loudest) : 1;
  return gain > 1 ? samples.map((sample) => limit(sample * gain)) : samples;
}

/**
 * Pendant l'enregistrement : le gain monte doucement si le son reste faible, et baisse aussitôt
 * s'il devient fort. `firstGain` : celui de l'enregistrement d'avant, sur le même téléphone.
 */
export function createAutoGain(firstGain = 1) {
  let gain = Math.max(1, Math.min(MAX_GAIN, firstGain));
  let loudest = 0;
  let previousPeak = 0;
  let heardSeconds = 0;

  /** Rend le bloc à son nouveau volume. */
  function process(samples, sampleRate) {
    const seconds = samples.length / sampleRate;
    const peak = findPeak(samples);
    // Un choc ne dure qu'un bloc : le limiteur suffit.
    const lasting = Math.min(peak, previousPeak);
    previousPeak = peak;
    const isMusic = peak > LOWEST_PEAK && peak > PAUSE_SHARE * loudest;
    if (isMusic) {
      loudest = Math.max(lasting, loudest * 0.5 ** (seconds / FORGET_SECONDS));
      heardSeconds += seconds;
    }
    const before = gain;
    if (loudest) gain = follow(toGain(loudest), isMusic ? seconds : 0);
    const step = (gain - before) / samples.length;
    return samples.map((sample, index) => limit(sample * (before + step * index)));
  }

  function follow(wanted, seconds) {
    if (wanted <= gain) return wanted;
    const decibels = (heardSeconds < LISTENING_SECONDS ? FAST_RISE : SLOW_RISE) * seconds;
    return Math.min(wanted, gain * 10 ** (decibels / 20));
  }

  return { process, getGain: () => gain, hasHeardMusic: () => heardSeconds > LISTENING_SECONDS };
}
