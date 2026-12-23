/**
 * Garde la mélodie d'un enregistrement de session : coupe les basses des accompagnateurs et les aigus
 * parasites, puis remonte le volume. Testé par tests/unit/recorder.test.mjs.
 */
const LOWEST_HERTZ = 230;
const HIGHEST_HERTZ = 3200;
const QUALITY = 0.707;
const TARGET_LEVEL = 0.5;

export function keepMelody(samples, sampleRate) {
  const cutLows = createFilter("highpass", LOWEST_HERTZ / sampleRate);
  const cutHighs = createFilter("lowpass", HIGHEST_HERTZ / sampleRate);
  const melody = applyFilter(applyFilter(applyFilter(samples, cutLows), cutLows), cutHighs);
  return raiseVolume(melody);
}

/** Filtre du second ordre. `frequency` : fréquence de coupure divisée par le débit. */
function createFilter(type, frequency) {
  const angle = 2 * Math.PI * frequency;
  const cosine = Math.cos(angle);
  const alpha = Math.sin(angle) / (2 * QUALITY);
  const isHighpass = type === "highpass";
  const side = (isHighpass ? 1 + cosine : 1 - cosine) / 2;
  const middle = isHighpass ? -2 * side : 2 * side;
  const scale = 1 + alpha;
  return {
    inputs: [side / scale, middle / scale, side / scale],
    outputs: [(-2 * cosine) / scale, (1 - alpha) / scale],
  };
}

function applyFilter(samples, { inputs: [b0, b1, b2], outputs: [a1, a2] }) {
  let input1 = 0;
  let input2 = 0;
  let output1 = 0;
  let output2 = 0;
  return samples.map((input) => {
    const output = b0 * input + b1 * input1 + b2 * input2 - a1 * output1 - a2 * output2;
    [input2, input1, output2, output1] = [input1, input, output1, output];
    return output;
  });
}

function raiseVolume(samples) {
  const highest = samples.reduce((level, sample) => Math.max(level, Math.abs(sample)), 0);
  if (!highest || highest >= TARGET_LEVEL) return samples;
  return samples.map((sample) => (sample * TARGET_LEVEL) / highest);
}
