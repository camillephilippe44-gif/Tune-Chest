/**
 * Mesure du stroboscope. Calcul pur, testé par tests/unit/strobe.test.mjs.
 *
 * Comme le disque d'un accordeur stroboscopique : le son est comparé à la note visée, et l'on
 * mesure à quelle vitesse il glisse par rapport à elle. C'est bien plus fin que de chercher sa
 * hauteur : un écart d'un dixième de cent se voit.
 */

/** Bandes affichées : la note, puis ses deux octaves, présentes dans le son des instruments. */
export const BAND_MULTIPLES = [1, 2, 4];
/** Le filtre ne garde que ce qui est autour de la bande ; trois passages écartent les voisines. */
const FILTER_WIDTH = 1 / 10;
const FILTER_PASSES = 3;
/** Le glissement est relevé toutes les 4 ms environ, et sa moyenne porte sur un quart de seconde. */
const STEP_SECONDS = 0.004;
const AVERAGE_SECONDS = 0.25;
const SILENCE = 1e-9;
/** Une bande trop faible à côté des autres n'est que du bruit. */
const WEAK_BAND = 0.02;

/** `target` : fréquence visée en hertz. Les blocs donnés à `read` doivent se suivre. */
export function createStrobeMeter(target, sampleRate) {
  const bands = BAND_MULTIPLES.map((multiple) => createBand(target, multiple, sampleRate));
  return {
    target,
    read(samples) {
      for (const band of bands) band.read(samples);
    },
    /** `[{ drift: tours par seconde (positif : trop haut), strength: 0 à 1 }]`. */
    getBands() {
      const powers = bands.map((band) => band.getPower());
      const strongest = Math.max(...powers, SILENCE);
      return bands.map((band, index) => ({
        drift: band.getDrift(),
        strength: Math.sqrt(powers[index] / strongest),
      }));
    },
    /** Écart en centièmes de demi-ton, d'après les bandes présentes dans le son ; `null` en silence. */
    getCents() {
      const strongest = Math.max(...bands.map((band) => band.getPower()));
      if (strongest < SILENCE) return null;
      let weights = 0;
      let drift = 0;
      for (const band of bands) {
        const weight = band.getPower();
        if (weight < strongest * WEAK_BAND) continue;
        weights += weight;
        drift += (weight * band.getDrift()) / band.multiple;
      }
      return 1200 * Math.log2(1 + drift / weights / target);
    },
  };
}

function createBand(target, multiple, sampleRate) {
  const turn = (2 * Math.PI * target * multiple) / sampleRate;
  const smoothing = 1 - Math.exp((-2 * Math.PI * target * FILTER_WIDTH) / sampleRate);
  const step = Math.max(1, Math.round(STEP_SECONDS * sampleRate));
  const forgetting = Math.exp(-step / (AVERAGE_SECONDS * sampleRate));
  const real = new Float64Array(FILTER_PASSES);
  const imaginary = new Float64Array(FILTER_PASSES);
  const last = FILTER_PASSES - 1;
  const previous = { real: 0, imaginary: 0 };
  // Somme des petits tours faits d'un relevé à l'autre : les relevés forts comptent davantage.
  const sum = { real: 0, imaginary: 0 };
  let phase = 0;
  let count = 0;

  function filter(sample) {
    let x = sample * Math.cos(phase);
    let y = -sample * Math.sin(phase);
    for (let pass = 0; pass < FILTER_PASSES; pass++) {
      x = real[pass] += smoothing * (x - real[pass]);
      y = imaginary[pass] += smoothing * (y - imaginary[pass]);
    }
    phase += turn;
    if (phase > 2 * Math.PI) phase -= 2 * Math.PI;
  }

  function measureTurn() {
    const x = real[last];
    const y = imaginary[last];
    sum.real = sum.real * forgetting + x * previous.real + y * previous.imaginary;
    sum.imaginary = sum.imaginary * forgetting + y * previous.real - x * previous.imaginary;
    previous.real = x;
    previous.imaginary = y;
  }

  return {
    multiple,
    read(samples) {
      for (const sample of samples) {
        filter(sample);
        if (++count % step === 0) measureTurn();
      }
    },
    getPower: () => Math.hypot(sum.real, sum.imaginary),
    getDrift: () => (Math.atan2(sum.imaginary, sum.real) / (2 * Math.PI)) * (sampleRate / step),
  };
}
