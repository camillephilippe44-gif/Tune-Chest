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

/** Espace dans un texte ; partout ailleurs, une liste comprise, elle sert à la lecture. */
export const isWritingSpace = (event) => isTyping(event) && event.target.tagName !== "SELECT";

/** ⌘ sur Mac, Ctrl ailleurs. Ctrl + Alt est la touche AltGr de Windows : elle écrit un signe. */
export const hasCommand = ({ metaKey, ctrlKey, altKey }) => metaKey || (ctrlKey && !altKey);
export const hasModifier = ({ metaKey, ctrlKey, altKey }) => metaKey || ctrlKey || altKey;

const REACHED_WITH_TAB = ":is(button, a, summary, [role='button'], [tabindex='0']):focus-visible";
/** Entrée actionne d'abord le bouton atteint avec la touche Tab ; espace, jamais. */
export const isPressingButton = ({ key, target }) =>
  key === "Enter" && Boolean(target?.matches?.(REACHED_WITH_TAB));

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

/** Une fenêtre couvre tout l'écran. */
function isOpenWindow(element) {
  return element.classList.contains("overlay") && element.getClientRects().length > 0;
}
