/** Petits outils pour lire un document XML. */

/** Texte du premier élément trouvé ; vide s'il n'y en a pas. */
export const readText = (element, selector) =>
  element?.querySelector(selector)?.textContent.trim() || "";

export const readNumber = (element, selector) => Number(readText(element, selector)) || 0;

export const has = (element, selector) => Boolean(element.querySelector(selector));

/** Enfants directs qui ont ce nom. */
export const listChildren = (element, name) =>
  [...element.children].filter((child) => child.tagName === name);
