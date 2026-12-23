/** Réduit une photo carrée, pour qu'elle voyage vite avec un profil ou un groupe. */

const SIZE = 96;
const TYPES = ["image/webp", "image/jpeg"];
const QUALITIES = [0.72, 0.6, 0.5, 0.4];
/** Longueurs du texte data:. */
const GOOD_LENGTH = 6000;
const MAX_LENGTH = 9000;

/** `source` : adresse de l'image ou texte data:. Échoue si elle est illisible ou trop lourde. */
export async function shrinkImage(source) {
  const canvas = drawSmall(await loadImage(source));
  let smallest = "";
  for (const type of TYPES) {
    for (const quality of QUALITIES) {
      const photo = canvas.toDataURL(type, quality);
      // Le navigateur ne sait pas écrire ce type d'image.
      if (!photo.startsWith(`data:${type}`)) break;
      if (!smallest || photo.length < smallest.length) smallest = photo;
      if (photo.length < GOOD_LENGTH) break;
    }
  }
  if (!smallest || smallest.length > MAX_LENGTH) {
    throw new Error("Photo trop lourde, essaie une autre image.");
  }
  return smallest;
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Photo illisible."));
    image.src = source;
  });
}

function drawSmall(image) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, SIZE, SIZE);
  return canvas;
}
