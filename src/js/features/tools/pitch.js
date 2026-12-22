/** Hauteur d'un son. Calcul pur, testé par tests/unit/pitch.test.mjs. */

const LOWEST_HZ = 55;
const HIGHEST_HZ = 1400;
const WINDOW = 2048;
/** Défaut de périodicité : en dessous du premier, note sûre ; au-dessus du second, bruit. */
const SURE = 0.12;
const DOUBTFUL = 0.3;

const A4_MIDI = 69;
const IN_TUNE_CENTS = 3;
const CLOSE_CENTS = 12;
/** Au-delà de cet écart (en demi-tons), la note jouée n'est pas une corde de l'instrument. */
const STRING_RANGE = 2.5;

const FRENCH = ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const LETTERS = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

/**
 * Fréquence du son en hertz, ou 0 si ce n'est pas une note (méthode YIN : cherche le décalage
 * pour lequel le son se répète). `threshold` : volume minimal.
 */
export function detectPitch(samples, sampleRate, threshold) {
  const window = Math.min(WINDOW, samples.length >> 1);
  const shortest = Math.floor(sampleRate / HIGHEST_HZ);
  const longest = Math.min(samples.length - window - 1, Math.floor(sampleRate / LOWEST_HZ));
  if (getVolume(samples, window) < threshold) return 0;

  const differences = measureDifferences(samples, window, longest);
  const period = findPeriod(differences, shortest, longest);
  return period ? sampleRate / refinePeriod(differences, period) : 0;
}

function getVolume(samples, window) {
  let energy = 0;
  for (let index = 0; index < window; index++) energy += samples[index] * samples[index];
  return Math.sqrt(energy / window);
}

/** Différence entre le son et lui-même décalé, rapportée à la moyenne des décalages plus courts. */
function measureDifferences(samples, window, longest) {
  const differences = new Float32Array(longest + 2);
  differences[0] = 1;
  let total = 0;
  for (let shift = 1; shift <= longest + 1; shift++) {
    let difference = 0;
    for (let index = 0; index < window; index++) {
      const gap = samples[index] - samples[index + shift];
      difference += gap * gap;
    }
    total += Math.fround(difference);
    differences[shift] = total ? (Math.fround(difference) * shift) / total : 1;
  }
  return differences;
}

/** Premier creux assez net ; sinon le plus profond, s'il n'est pas trop douteux. */
function findPeriod(differences, shortest, longest) {
  let deepest = shortest;
  for (let shift = shortest; shift <= longest; shift++) {
    if (differences[shift] < SURE) {
      while (shift < longest && differences[shift + 1] < differences[shift]) shift++;
      return shift;
    }
    if (differences[shift] < differences[deepest]) deepest = shift;
  }
  return differences[deepest] < DOUBTFUL ? deepest : 0;
}

/** Place le creux entre deux échantillons, avec une parabole. */
function refinePeriod(differences, period) {
  const before = differences[period - 1];
  const at = differences[period];
  const after = differences[period + 1];
  const curvature = before - 2 * at + after;
  return curvature ? period + (0.5 * (before - after)) / curvature : period;
}

/**
 * Compare une fréquence à la corde la plus proche, ou à la note la plus proche.
 * `reference` : fréquence du La. Rend la note visée et l'écart en centièmes de demi-ton.
 */
export function comparePitch(frequency, reference, strings) {
  const played = A4_MIDI + 12 * Math.log2(frequency / reference);
  const getGap = ({ midi, cents }) => Math.abs(played - (midi + cents / 100));
  const gaps = strings.map(getGap);
  const smallest = Math.min(...gaps);
  const stringIndex = smallest < STRING_RANGE ? gaps.indexOf(smallest) : -1;

  const target = strings[stringIndex] || { midi: Math.round(played), cents: 0 };
  const targetMidi = target.midi + target.cents / 100;
  const cents = (played - targetMidi) * 100;
  return {
    ...describeNote(target.midi),
    stringIndex,
    cents,
    targetFrequency: reference * 2 ** ((targetMidi - A4_MIDI) / 12),
    isInTune: Math.abs(cents) < IN_TUNE_CENTS,
    isClose: Math.abs(cents) < CLOSE_CENTS,
  };
}

/** Nom français, lettre et octave d'une note MIDI. */
export function describeNote(midi) {
  const position = ((midi % 12) + 12) % 12;
  return {
    name: FRENCH[position],
    letter: LETTERS[position],
    octave: Math.floor(midi / 12) - 1,
  };
}
