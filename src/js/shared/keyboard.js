/** Clavier : savoir si l'on écrit dans un champ, et quelle fenêtre est devant. */

const NOT_TEXT = ["checkbox", "radio", "range", "button", "color"];

/** Vrai si une touche s'écrit dans cet élément : ce n'est alors pas un raccourci. */
export function isTypingIn(element) {
  if (!element) return false;
  const { tagName, type, isContentEditable } = element;
  if (tagName === "INPUT") return !NOT_TEXT.includes(type);
  return tagName === "TEXTAREA" || tagName === "SELECT" || Boolean(isContentEditable);
}
export const isTyping = (event) => isTypingIn(event.target);

/** Fenêtre ouverte par-dessus les autres, ou `null`. */
export function findTopWindow() {
  const windows = [...document.querySelectorAll("body > div")].filter(isOpenWindow);
  const getLevel = (element) => Number(getComputedStyle(element).zIndex) || 0;
  // À hauteur égale, la dernière de la page est devant.
  return windows.reduce(
    (top, element) => (top && getLevel(top) > getLevel(element) ? top : element),
    null,
  );
}

/** Une fenêtre couvre tout l'écran. Celles de l'ancien code l'écrivent dans leur style. */
function isOpenWindow(element) {
  const style = element.getAttribute("style") || "";
  const isOldWindow = /position:\s*fixed/.test(style) && /inset:\s*0/.test(style);
  const isWindow = element.classList.contains("overlay") || isOldWindow;
  return isWindow && element.getClientRects().length > 0;
}
