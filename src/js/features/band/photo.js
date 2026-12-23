/** Photo du groupe : petite image carrée, synchronisée avec le groupe. */
import { notify, saveData, toast } from "../../shared/legacy.js";
import { cropImage } from "../../shared/legacy-band.js";
import { shrinkImage } from "../../shared/shrink-image.js";
import { render } from "./templates.js";

/** `size` : `small` ou `large`. */
export function createBandPhoto(band, size) {
  const { content, refs } = render(band.img ? "band-photo" : "band-photo-missing");
  refs.photo.classList.add(`is-${size}`);
  if (band.img) refs.photo.src = band.img;
  return content;
}

export function choosePhoto(band, onChange) {
  const { refs } = render("photo-input");
  refs.input.addEventListener("change", async () => {
    const [file] = refs.input.files;
    if (!file) return;
    try {
      const image = await cropImage(file);
      if (!image) return;
      band.img = await shrinkImage(image);
      saveData();
      onChange();
      toast("🖼 Photo du groupe enregistrée", band.name || "");
    } catch (error) {
      notify(error?.message || "Image illisible.");
    }
  });
  refs.input.click();
}
