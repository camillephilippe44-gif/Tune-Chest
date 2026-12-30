/** Au stylet, la page ne bouge pas toute seule. */
const HOLD_MS = 700;
/** Le clavier est vraiment ouvert : Safari a raison de montrer la case. */
const KEYBOARD_HEIGHT = 160;

let release = () => {};

/** Safari recentre la page sur le champ où l'on entre : on la garde où elle est, un court instant. */
export function holdStill(scroller) {
  release();
  const { visualViewport: view } = window;
  const [top, height, page] = [scroller.scrollTop, view?.height || 0, window.scrollY];
  const endTime = performance.now() + HOLD_MS;
  let isHeld = true;
  release = () => {
    isHeld = false;
    for (const name of ["wheel", "pointerdown"]) removeEventListener(name, release, true);
  };
  // La personne reprend la main.
  for (const name of ["wheel", "pointerdown"]) addEventListener(name, release, true);
  requestAnimationFrame(hold);

  function hold() {
    const isTyping = view && height - view.height > KEYBOARD_HEIGHT;
    if (!isHeld || isTyping || performance.now() > endTime) {
      release();
      return;
    }
    if (scroller.scrollTop !== top) scroller.scrollTop = top;
    if (window.scrollY !== page) window.scrollTo(window.scrollX, page);
    requestAnimationFrame(hold);
  }
}

/**
 * Première case dont le milieu est visible, ou `null`.
 */
export function findFirstVisible(scroller, cells) {
  const { top, bottom } = scroller.getBoundingClientRect();
  return (
    [...cells].find((cell) => {
      const box = cell.getBoundingClientRect();
      return (box.top + box.bottom) / 2 > top && box.top < bottom;
    }) || null
  );
}

/** `find` cherche la case, avant et après un nouveau dessin ; la fonction rendue la remet en place. */
export function rememberPlace(scroller, find) {
  const before = find()?.getBoundingClientRect().top;
  return () => {
    const after = find()?.getBoundingClientRect().top;
    if (before !== undefined && after !== undefined) scroller.scrollTop += after - before;
  };
}
