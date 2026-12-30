/** Dessin d'une image de la caméra. Calculs seulement, testés par tests/unit/video-preview.test.mjs. */

/** Une vraie caméra donne toujours un peu de lumière, même dans une pièce sombre. */
const DARKEST = 6;
const CHANNELS = 4;

/** `pixels` : rouge, vert, bleu, opacité, à la suite. */
export function isBlank(pixels) {
  return pixels.every((value, index) => index % CHANNELS === CHANNELS - 1 || value < DARKEST);
}

/** L'image du capteur est couchée alors que le film est debout, ou l'inverse. */
export const isLyingDown = (image, film) =>
  Boolean(film.width && film.height) &&
  image.width !== image.height &&
  image.width > image.height !== film.width > film.height;
