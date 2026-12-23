/** Demande le micro à l'iPhone, et explique pourquoi il est refusé. */

/** Sans traitement de la voix, qui abîme la musique ; sinon, n'importe quel micro. */
const RAW_SOUND = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
/** Attente avant chaque essai : le micro met parfois un moment à se libérer. */
const DELAYS_MS = [0, 400, 900, 1600];
const REFUSED = "NotAllowedError";

const REFUSED_MESSAGE =
  "Micro refusé. Autorise le micro quand l’iPhone le demande (ou dans Réglages → Safari → Micro), " +
  "puis touche à nouveau le bouton.";

const TRY_AGAIN =
  "Touche à nouveau le bouton ; si ça persiste, ferme complètement l’appli " +
  "(balaye-la vers le haut) puis rouvre-la.";

export async function acquireStream() {
  let lastError;
  for (const [attempt, delay] of DELAYS_MS.entries()) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const audio = attempt % 2 ? true : RAW_SOUND;
      return await navigator.mediaDevices.getUserMedia({ audio });
    } catch (error) {
      lastError = error;
      if (error?.name === REFUSED && attempt > 0) break;
    }
  }
  throw lastError;
}

export function describeMicrophoneError(error) {
  const name = error?.name || "erreur";
  if (name === REFUSED) return REFUSED_MESSAGE;
  return `Micro indisponible (${name}). ${TRY_AGAIN}`;
}
