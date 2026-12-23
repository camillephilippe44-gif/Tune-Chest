/** Décodage d'un fichier audio par le navigateur. */
const SAMPLE_RATES = [16000, 22050, 44100];

/** Rend un `AudioBuffer`. Essaie les débits dans l'ordre : tous les navigateurs ne les ont pas tous. */
export async function decodeAudio(bytes, sampleRates = SAMPLE_RATES) {
  let failure = new Error("format audio non lu");
  for (const sampleRate of sampleRates) {
    try {
      // Le décodage vide le tableau reçu : on lui donne une copie.
      return await decodeOnce(bytes.slice(0), sampleRate);
    } catch (error) {
      failure = error || failure;
    }
  }
  throw failure;
}

function decodeOnce(bytes, sampleRate) {
  const OfflineAudioContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const context = new OfflineAudioContext(1, 1, sampleRate);
  // Les anciens Safari ne rendent pas de promesse : ils appellent les deux fonctions.
  return new Promise((resolve, reject) => {
    context.decodeAudioData(bytes, resolve, reject)?.catch(reject);
  });
}
