/** Défilement automatique d'une page du Live : trois vitesses, plus rapides avec un grand texte. */
import { liveSettings } from "./live-settings.js";

/** Pixels par milliseconde, à la vitesse 1 et à la taille normale. */
const PIXELS_PER_MS = 0.012;
const NORMAL_TEXT_SIZE = 22;
/** Le temps de l'introduction, avant que la page bouge. */
const DELAY_MS = 8000;

export function createAutoScroll() {
  let request = 0;
  let waiting = 0;

  function stop() {
    clearTimeout(waiting);
    cancelAnimationFrame(request);
  }

  /** Fait défiler `page`, après un moment, à la vitesse choisie. */
  function start(page) {
    stop();
    if (!liveSettings.scrollSpeed) return;
    waiting = setTimeout(() => scroll(page), DELAY_MS);
  }

  function scroll(page) {
    const ratio = liveSettings.textSize / NORMAL_TEXT_SIZE;
    const speed = liveSettings.scrollSpeed * PIXELS_PER_MS * ratio;
    let previousTime = 0;
    let remainder = 0;
    const step = (time) => {
      if (previousTime) remainder += (time - previousTime) * speed;
      const pixels = Math.floor(remainder);
      page.scrollTop += pixels;
      remainder -= pixels;
      previousTime = time;
      request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);
  }
  return { start, stop };
}
