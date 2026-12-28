/** Remet l'écran à la hauteur où il était, sauf si la personne le fait déjà défiler. */

/** L'écran grandit pendant qu'il se remplit : la position est reprise plusieurs fois. */
const DELAYS_MS = [60, 400, 1200];
const TOLERANCE = 40;

export function restoreScroll(top) {
  let isUserScrolling = false;
  const stop = () => (isUserScrolling = true);
  addEventListener("touchstart", stop, { once: true, passive: true });
  addEventListener("wheel", stop, { once: true, passive: true });
  for (const delay of DELAYS_MS) {
    setTimeout(() => {
      const isAway = Math.abs(window.scrollY - top) > TOLERANCE;
      if (isAway && !isUserScrolling) window.scrollTo(0, top);
    }, delay);
  }
}
