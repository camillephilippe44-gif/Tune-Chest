/**
 * Défilement automatique d'une page du Live : à trois vitesses, ou selon la durée du titre. Le doigt
 * et la pédale gardent la main : la page repart de là où on l'a mise.
 */
import { BY_DURATION, liveSettings } from "./live-settings.js";
import { getScrollAt, getSecondsAt } from "./scroll-plan.js";

/** Pixels par seconde, à la vitesse 1 et à la taille normale. */
const PIXELS_PER_SECOND = 12;
const NORMAL_TEXT_SIZE = 22;
/** Le temps de l'introduction, avant que la page bouge à vitesse fixe. */
const DELAY_MS = 8000;
/** La page déplacée à la main repart quand elle est restée immobile un moment. */
const STILL_MS = 700;
/** Les navigateurs arrondissent la position. */
const ROUNDING_PX = 1.5;

export function createAutoScroll() {
  let request = 0;
  let waiting = 0;
  let movedAt = -Infinity;

  function stop() {
    clearTimeout(waiting);
    cancelAnimationFrame(request);
  }

  /** `duration` : celle du titre, en secondes, si on la connaît. */
  function start(page, duration) {
    stop();
    movedAt = -Infinity;
    const { scrollSpeed } = liveSettings;
    if (!scrollSpeed) return;
    if (scrollSpeed !== BY_DURATION) {
      waiting = setTimeout(() => follow(page, createSteadyPace(page)), DELAY_MS);
      return;
    }
    const pace = duration && createSongPace(page, duration);
    if (pace) follow(page, pace);
  }

  /** `pace` : `move(seconds)` rend la position voulue ; `resume(scroll)` repart d'une autre. */
  function follow(page, pace) {
    let previousTime = performance.now();
    let written = page.scrollTop;
    const step = (time) => {
      const { scrollTop } = page;
      const seconds = Math.max(0, time - previousTime) / 1000;
      previousTime = time;
      request = requestAnimationFrame(step);
      if (Math.abs(scrollTop - written) > ROUNDING_PX) {
        movedAt = time;
        written = scrollTop;
        pace.resume(scrollTop);
      }
      if (time - movedAt < STILL_MS) return;
      const wanted = Math.round(pace.move(seconds));
      if (wanted <= scrollTop) return;
      page.scrollTop = wanted;
      written = page.scrollTop;
    };
    request = requestAnimationFrame(step);
  }
  /** Le doigt ou la pédale va déplacer la page : on lui laisse la place. */
  const giveWay = () => (movedAt = performance.now());
  return { giveWay, start, stop };
}

function createSteadyPace(page) {
  let position = page.scrollTop;
  const speed =
    (liveSettings.scrollSpeed * PIXELS_PER_SECOND * liveSettings.textSize) / NORMAL_TEXT_SIZE;
  return {
    move: (seconds) => (position += seconds * speed),
    resume: (scroll) => (position = scroll),
  };
}

/** Les paroles, ou toute la page d'une suite. Une grille de chanson, jouée en boucle, ne bouge pas. */
function createSongPace(page, duration) {
  const isSet = page.matches(".is-set");
  const holder = isSet ? page.firstElementChild : page.querySelector(".live-lyrics");
  if (!holder) return null;
  let elapsed = 0;
  /** Relu à chaque fois : tourner l'écran change les hauteurs. */
  const measure = () => {
    const { top, height } = holder.getBoundingClientRect();
    const start = top - page.getBoundingClientRect().top + page.scrollTop;
    return { top: start, height, screen: page.clientHeight, duration };
  };
  return {
    move: (seconds) => getScrollAt((elapsed += seconds), measure()),
    // Remontée tout en haut : la chanson reprend du début.
    resume(scroll) {
      elapsed = scroll <= ROUNDING_PX ? 0 : getSecondsAt(scroll, measure());
    },
  };
}
