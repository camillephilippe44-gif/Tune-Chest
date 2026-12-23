/** Petits outils pour les dessins d'abcjs. */

const SVG = "http://www.w3.org/2000/svg";

export function createShape(name, attributes = {}) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

/** Cadre d'un élément, ou `null` s'il n'est pas affiché. */
export function measure(element) {
  try {
    return element.getBBox();
  } catch {
    return null;
  }
}

/**
 * Nombre écrit par abcjs dans une classe : « abcjs-l2 » → « 2 » pour `l` (ligne).
 * Aussi `m` (mesure), `n` (note) et `v` (voix). `null` si la classe est absente.
 */
export function readIndex(element, letter) {
  const match = new RegExp(`(?:^|\\s)abcjs-${letter}(\\d+)(?:\\s|$)`).exec(getClass(element));
  return match && match[1];
}
export const getClass = (element) => element.getAttribute("class") || "";
