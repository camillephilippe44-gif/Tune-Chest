/**
 * Gestes du Live. Glisser de côté change de titre, et de haut en bas ne fait que défiler : le
 * navigateur s'en charge. Ici : toucher la page, et tenir le petit ✕ pour quitter.
 */
const HOLD_MS = 700;

export function listenToTouches(element, onTouch) {
  element.addEventListener("contextmenu", (event) => event.preventDefault());
  element.addEventListener("click", onTouch);
}

/** Bouton qui ne répond que si l'on reste appuyé dessus. Rend la fonction qui oublie l'appui. */
export function listenToHold(button, onHold) {
  let holding = 0;
  const release = () => {
    clearTimeout(holding);
    button.classList.remove("is-held");
  };
  button.addEventListener("pointerdown", (event) => {
    release();
    if (!event.isPrimary) return;
    // Le bouton ne garde pas le clavier : la pédale continue de tourner les pages.
    event.preventDefault();
    button.classList.add("is-held");
    holding = setTimeout(onHold, HOLD_MS);
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(name, release);
  }
  button.addEventListener("contextmenu", (event) => event.preventDefault());
  return release;
}
