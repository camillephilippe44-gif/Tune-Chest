/**
 * Deux appuis rapides sur une barre à curseur la remettent à sa position d'origine.
 * Il suffit d'écrire cette position dans `data-origin`, sur le curseur ou sur ce qui l'entoure.
 * Pas sur les barres de lecture : revenir au début n'y est pas une remise à l'origine.
 */
const LONGEST_TAP = 350;
const LONGEST_PAUSE = 350;
/** Deux appuis plus éloignés sont deux réglages. */
const FARTHEST = 24;
/** Le navigateur place d'abord lui-même le curseur sous le doigt. */
const RESET_DELAY = 30;

/**
 * Rend une fonction, vraie au deuxième appui d'une paire.
 * Un appui : `{ bar, x, y, start, end }`, en pixels et millisecondes.
 */
export function createDoubleTapReader() {
  let previous = null;
  return function isDoubleTap(tap) {
    const isTap = tap.end - tap.start <= LONGEST_TAP;
    const isDouble =
      isTap &&
      previous?.bar === tap.bar &&
      tap.start - previous.end <= LONGEST_PAUSE &&
      Math.hypot(tap.x - previous.x, tap.y - previous.y) <= FARTHEST;
    previous = isTap && !isDouble ? tap : null;
    return isDouble;
  };
}

export function listenToDoubleTaps() {
  const isDoubleTap = createDoubleTapReader();
  let press = null;
  const now = () => performance.now();
  // Avant les lecteurs, qui gardent parfois l'appui pour eux.
  const options = { capture: true, passive: true };
  document.addEventListener(
    "pointerdown",
    ({ target, clientX: x, clientY: y }) => {
      const bar = target.closest?.("[data-origin]");
      press = bar ? { bar, x, y, start: now() } : null;
    },
    options,
  );
  document.addEventListener(
    "pointerup",
    ({ clientX, clientY }) => {
      if (!press) return;
      const { bar, x, y } = press;
      const hasMoved = Math.hypot(clientX - x, clientY - y) > FARTHEST / 2;
      // Un glissement compte comme un appui trop long.
      const end = hasMoved ? Infinity : now();
      if (isDoubleTap({ ...press, end })) setTimeout(() => reset(bar), RESET_DELAY);
      press = null;
    },
    options,
  );
}

/** Comme si on avait déplacé le curseur : l'écran réagit de la même façon. */
function reset(bar) {
  const slider = bar.matches("input") ? bar : bar.querySelector("input");
  slider.value = bar.dataset.origin;
  slider.dispatchEvent(new Event("input", { bubbles: true }));
  slider.dispatchEvent(new Event("change", { bubbles: true }));
  navigator.vibrate?.(10);
}
