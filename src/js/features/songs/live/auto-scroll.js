/** Défilement automatique d'une page du Live : trois vitesses, plus rapides avec un grand texte. */
import { liveSettings } from "./live-settings.js";

const MAX_SPEED = 3;
/** Pixels par milliseconde, à la vitesse 1 et à la taille normale. */
const PIXELS_PER_MS = 0.012;
const NORMAL_TEXT_SIZE = 22;

/** `getPage` rend l'élément à faire défiler. */
export function createAutoScroll(getPage) {
  let speed = 0;
  let request = 0;
  let previousTime = 0;
  let remainder = 0;

  function step(time) {
    const page = getPage();
    if (page && previousTime) {
      const ratio = liveSettings.textSize / NORMAL_TEXT_SIZE;
      remainder += (time - previousTime) * speed * PIXELS_PER_MS * ratio;
      const pixels = Math.floor(remainder);
      page.scrollTop += pixels;
      remainder -= pixels;
    }
    previousTime = time;
    request = requestAnimationFrame(step);
  }

  function restart() {
    previousTime = 0;
    remainder = 0;
  }
  function stop() {
    speed = 0;
    cancelAnimationFrame(request);
  }
  /** Vitesse suivante, puis arrêt. Rend la vitesse, 0 à l'arrêt. */
  function changeSpeed() {
    const next = speed >= MAX_SPEED ? 0 : speed + 1;
    stop();
    speed = next;
    restart();
    if (speed) request = requestAnimationFrame(step);
    return speed;
  }
  return { changeSpeed, restart, stop };
}
