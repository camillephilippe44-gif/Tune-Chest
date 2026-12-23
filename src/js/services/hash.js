/** Empreinte courte d'un texte : dit si un contenu a changé, sans le garder. */
export function hashText(text) {
  let hash = 5381;
  for (let index = 0; index < text.length; index++) {
    hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0;
  }
  return `${hash.toString(36)}:${text.length}`;
}
