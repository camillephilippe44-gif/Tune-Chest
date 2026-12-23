/** Fichier audio → échantillons, au débit de l'analyse. */

export const ANALYSIS_RATE = 16000;
/** Débits essayés : certains iPhone refusent le premier. */
const DECODING_RATES = [ANALYSIS_RATE, 22050, 44100];

const getOfflineContext = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

/** Rend un son d'un seul canal à 16 000 Hz, ou échoue si le format n'est pas lu. */
export async function decodeAudio(bytes) {
  const audio = await decodeAtAnyRate(bytes);
  return audio.sampleRate === ANALYSIS_RATE ? audio.getChannelData(0) : resample(audio);
}

async function decodeAtAnyRate(bytes) {
  const OfflineContext = getOfflineContext();
  let lastError;
  for (const rate of DECODING_RATES) {
    try {
      const context = new OfflineContext(1, 1, rate);
      // Le décodage vide son tableau d'octets : on lui en donne une copie.
      return await new Promise((resolve, reject) => {
        context.decodeAudioData(bytes.slice(0), resolve, reject)?.catch?.(reject);
      });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("format audio non lu");
}

async function resample(audio) {
  const OfflineContext = getOfflineContext();
  const length = Math.max(1, Math.round(audio.duration * ANALYSIS_RATE));
  const context = new OfflineContext(1, length, ANALYSIS_RATE);
  const source = context.createBufferSource();
  source.buffer = audio;
  source.connect(context.destination);
  source.start();
  return (await context.startRendering()).getChannelData(0);
}
