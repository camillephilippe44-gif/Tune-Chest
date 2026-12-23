/**
 * Sur iPhone et iPad, après le clavier ou l'écriture au stylet, la page reste parfois raccourcie :
 * la barre du bas flotte au milieu de l'écran. Un petit défilement force iOS à tout recalculer.
 */
const TALLER = "is-taller";

/** `requestAnimationFrame` : iOS ne recalcule qu'après avoir dessiné chaque étape. */
export function settleViewport() {
  const { scrollX, scrollY } = window;
  const root = document.documentElement;
  window.scrollTo(scrollX, scrollY + 1);
  requestAnimationFrame(() => {
    window.scrollTo(scrollX, scrollY);
    root.classList.add(TALLER);
    requestAnimationFrame(() => root.classList.remove(TALLER));
  });
}
