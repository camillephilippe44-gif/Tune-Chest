/** Bandeau « Annuler », en bas de l'écran pendant quelques secondes. */
import { render } from "./templates.js";

const USUAL_DURATION_MS = 8000;

/** Ferme le bandeau affiché, sans annuler. */
let closeCurrent = () => {};

/**
 * `title` en gras, `detail` ensuite ; `onUndo` si la personne annule, `onExpire` quand il n'est
 * plus possible d'annuler. Rend une fonction qui annule, comme le bouton.
 */
export function showUndoBar({
  icon = "",
  title = "",
  detail,
  onUndo,
  onExpire = () => {},
  duration,
}) {
  closeCurrent();
  const { refs } = render("undo-bar");
  if (icon) refs.title.before(`${icon} `);
  if (detail) refs.title.after(title ? ` · ${detail}` : detail);
  refs.title.textContent = title;

  let isOpen = true;
  const finish = (action) => {
    if (!isOpen) return;
    isOpen = false;
    closeCurrent = () => {};
    clearTimeout(timer);
    refs.bar.remove();
    action();
  };
  const undo = () => finish(onUndo);
  closeCurrent = () => finish(onExpire);
  const timer = setTimeout(closeCurrent, duration || USUAL_DURATION_MS);
  refs.undo.addEventListener("click", undo);
  refs.close.addEventListener("click", closeCurrent);
  document.body.append(refs.bar);
  return undo;
}
