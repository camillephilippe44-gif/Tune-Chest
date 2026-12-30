/** Où en est la page quand elle défile selon la durée du titre. Calcul pur, testé. */

/** Place de la ligne chantée, depuis le haut de l'écran : on voit surtout la suite. */
const READING_HEIGHT = 0.35;

/**
 * Le texte va de `top` à `top + height` dans la page, et se chante en `duration` secondes. La page
 * attend donc que la ligne chantée arrive à sa place, puis suit.
 */
export const getScrollAt = (seconds, { top, height, screen, duration }) =>
  top + (height * seconds) / duration - screen * READING_HEIGHT;

/** L'inverse : la page a été déplacée à la main, on repart de ce qu'elle montre. */
export const getSecondsAt = (scroll, { top, height, screen, duration }) =>
  Math.max(0, ((scroll + screen * READING_HEIGHT - top) * duration) / height);
