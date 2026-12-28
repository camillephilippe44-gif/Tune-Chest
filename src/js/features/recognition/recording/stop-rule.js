/** Arrêt automatique de l'enregistrement : après un silence, ou quand il est assez long. */

export const LONGEST_SECONDS = 60;
const SHORTEST_SECONDS = 8;
const SILENCE_SECONDS = 3.5;
/** Son : au-dessus de ce volume, et d'une part du plus fort entendu récemment. */
const LOWEST_LEVEL = 0.0012;
const LOUDEST_SHARE = 0.2;
const HEARD_LEVEL = 0.0025;
/** Durée sur laquelle le volume est lissé : un choc très court ne compte pas comme de la musique. */
const SMOOTHING_SECONDS = 0.25;
/** Le plus fort entendu s'oublie peu à peu. */
const FADE = 0.999;

/** Rend une fonction `shouldStop(level, seconds)` : volume et temps écoulé ; `longest` en secondes. */
export function createStopRule(longest = LONGEST_SECONDS) {
  let loudest = 0;
  let smooth = 0;
  let lastSeconds = 0;
  let lastSound = 0;
  return function shouldStop(level, seconds) {
    smooth += (level - smooth) * (1 - Math.exp((lastSeconds - seconds) / SMOOTHING_SECONDS));
    lastSeconds = seconds;
    loudest = Math.max(loudest * FADE, smooth);
    if (level > Math.max(LOWEST_LEVEL, LOUDEST_SHARE * loudest)) lastSound = seconds;
    const isSilent = loudest > HEARD_LEVEL && seconds - lastSound > SILENCE_SECONDS;
    return seconds >= longest || (isSilent && seconds >= SHORTEST_SECONDS);
  };
}
