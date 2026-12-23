/**
 * Repère les coupures du micro (écran verrouillé, appel, autre appli). Testé par
 * tests/unit/recorder-capture.test.mjs.
 */

/** Le micro donne plusieurs blocs par seconde : au-delà, il est coupé. */
export const CUT_AFTER_MS = 3000;
const RETRY_EVERY_MS = 4000;

/** `onCut(secondes)` : appelé quand le son revient après une coupure. */
export function createSilenceWatch(startedAt, onCut) {
  let lastSoundAt = startedAt;
  let lastRetryAt = 0;
  let retryCount = 0;
  return {
    hear(now) {
      const silence = now - lastSoundAt;
      lastSoundAt = now;
      retryCount = 0;
      if (silence > CUT_AFTER_MS) onCut(Math.round(silence / 1000));
    },
    /** Fin d'une pause : ce silence-là était voulu. */
    restart(now) {
      lastSoundAt = now;
    },
    /** Pas de son, et le dernier essai de relance est assez ancien. */
    shouldRetry(now) {
      const isCut = now - lastSoundAt > CUT_AFTER_MS;
      if (!isCut || now - lastRetryAt < RETRY_EVERY_MS) return false;
      lastRetryAt = now;
      retryCount++;
      return true;
    },
    /** Essais depuis le dernier son. */
    getRetryCount: () => retryCount,
    isCut: (now) => now - lastSoundAt > CUT_AFTER_MS,
  };
}
