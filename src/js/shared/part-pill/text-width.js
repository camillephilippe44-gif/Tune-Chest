/** Largeur d'un texte gras, en fois sa taille. */
/** Petite : les lettres d'Apple s'écartent quand elles sont petites, autant prévoir la place. */
const SIZE = 11;
const known = new Map();
let context = null;

export function measureText(text) {
  if (!known.has(text)) {
    context ??= document.createElement("canvas").getContext("2d");
    context.font = `800 ${SIZE}px ${getComputedStyle(document.body).fontFamily}`;
    known.set(text, context.measureText(text).width / SIZE);
  }
  return known.get(text);
}
