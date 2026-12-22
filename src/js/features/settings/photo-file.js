/** Choix d'une photo sur l'appareil, puis recadrage. */
import { cropPhoto } from "./photo-crop.js";

/** Rend la photo recadrée (texte data:), ou `null` si la personne annule. */
export async function choosePhoto() {
  const file = await chooseFile();
  return file ? cropPhoto(file) : null;
}

/** Sans réponse si la personne ferme la fenêtre : les navigateurs ne le signalent pas tous. */
function chooseFile() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;
    input.addEventListener("change", () => {
      input.remove();
      resolve(input.files[0]);
    });
    document.body.append(input);
    input.click();
  });
}
