/** Clavier de l'iPhone ouvert : la fenêtre suit la partie visible de l'écran. */
import { setCssVariables } from "../../../shared/dom.js";

const KEYBOARD_MIN_HEIGHT = 120;

/** Rend la fonction qui arrête de suivre. */
export function followKeyboard(dialog) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const update = () => {
    const isOpen = innerHeight - viewport.height > KEYBOARD_MIN_HEIGHT;
    dialog.classList.toggle("is-above-keyboard", isOpen);
    setCssVariables(dialog, {
      "--visible-top": `${viewport.offsetTop}px`,
      "--visible-height": `${viewport.height}px`,
    });
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}
