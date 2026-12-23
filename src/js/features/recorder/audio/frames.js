/**
 * Place des trames d'un fichier MP3 ou AAC : on peut alors lire, analyser ou couper un passage
 * sans décoder tout le fichier. Testé par tests/unit/recorder.test.mjs.
 *
 * Un index vaut `{ sampleRate, samplesPerFrame, positions }` ; la dernière position est la fin.
 */
import { isMp3 } from "../format.js";

const MP3_BIT_RATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const MP3_LOW_BIT_RATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const MPEG1 = 3;
const MPEG_RESERVED = 1;
const LAYER_3 = 1;
/** Débits par version de MPEG : 1, 2 et 2.5. */
const MP3_SAMPLE_RATES = {
  3: [44100, 48000, 32000],
  2: [22050, 24000, 16000],
  0: [11025, 12000, 8000],
};
const SMALLEST_MP3_FRAME = 5;

const AAC_SAMPLE_RATES = [
  96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350,
];
const AAC_SAMPLES = 1024;
const AAC_HEADER = 7;
const DEFAULT_SAMPLE_RATE = 22050;

const indexes = new WeakMap();

/** Index d'un enregistrement MP3 ou AAC. */
export async function readFrameIndex(recording) {
  const { blob } = recording;
  if (!indexes.has(blob)) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    indexes.set(blob, isMp3(recording) ? indexMp3(bytes) : indexAac(bytes));
  }
  return indexes.get(blob);
}

export function indexMp3(bytes) {
  const positions = [];
  let first = null;
  let offset = skipTitleTag(bytes);
  while (offset + 4 <= bytes.length) {
    const frame = readMp3Header(bytes, offset);
    if (!frame) {
      offset++;
      continue;
    }
    first ??= frame;
    positions.push(offset);
    offset += frame.length;
  }
  positions.push(bytes.length);
  const { sampleRate = DEFAULT_SAMPLE_RATE, samplesPerFrame = 1152 } = first || {};
  return { sampleRate, samplesPerFrame, positions };
}

/** Titre et pochette (« ID3 ») au début du fichier. */
function skipTitleTag(bytes) {
  if (String.fromCharCode(...bytes.slice(0, 3)) !== "ID3") return 0;
  const size = [6, 7, 8, 9].reduce((total, index) => (total << 7) | (bytes[index] & 127), 0);
  return 10 + size;
}

function readMp3Header(bytes, offset) {
  const [sync, kind, rates] = bytes.subarray(offset, offset + 3);
  if (sync !== 0xff || (kind & 0xe0) !== 0xe0) return null;
  const version = (kind >> 3) & 3;
  const layer = (kind >> 1) & 3;
  const bitRateIndex = rates >> 4;
  const sampleRateIndex = (rates >> 2) & 3;
  const padding = (rates >> 1) & 1;
  if (version === MPEG_RESERVED || layer !== LAYER_3) return null;
  if (!bitRateIndex || bitRateIndex === 15 || sampleRateIndex === 3) return null;

  const isMpeg1 = version === MPEG1;
  const bitRate = (isMpeg1 ? MP3_BIT_RATES : MP3_LOW_BIT_RATES)[bitRateIndex] * 1000;
  const sampleRate = MP3_SAMPLE_RATES[version][sampleRateIndex];
  const samplesPerFrame = isMpeg1 ? 1152 : 576;
  const length = Math.floor(((samplesPerFrame / 8) * bitRate) / sampleRate) + padding;
  return length < SMALLEST_MP3_FRAME ? null : { sampleRate, samplesPerFrame, length };
}

export function indexAac(bytes) {
  const positions = [];
  let sampleRate = DEFAULT_SAMPLE_RATE;
  let offset = 0;
  while (offset + AAC_HEADER <= bytes.length) {
    if (bytes[offset] !== 0xff || (bytes[offset + 1] & 0xf0) !== 0xf0) {
      offset++;
      continue;
    }
    const length =
      ((bytes[offset + 3] & 3) << 11) | (bytes[offset + 4] << 3) | (bytes[offset + 5] >> 5);
    if (length < AAC_HEADER) break;
    if (!positions.length) {
      sampleRate = AAC_SAMPLE_RATES[(bytes[offset + 2] >> 2) & 15] || DEFAULT_SAMPLE_RATE;
    }
    positions.push(offset);
    offset += length;
  }
  positions.push(bytes.length);
  return { sampleRate, samplesPerFrame: AAC_SAMPLES, positions };
}
