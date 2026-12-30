/**
 * Choix du groupe, en une fine ligne en haut des écrans de Band : Répertoire, Setlists, Live,
 * Dictaphone… Sa photo s'il en a une, et la liste des groupes s'il y en a plusieurs.
 */
import { addOptions } from "../../shared/dom.js";
import { createBandPhoto } from "./photo.js";
import { getBands, updateView, view } from "./store.js";
import { render } from "./templates.js";

export const getChosenBand = () => getBands()[view.c] || getBands()[0];

/** `onChange` est appelée quand un autre groupe est choisi. Vide s'il n'y a aucun groupe. */
export function createBandChoice(onChange) {
  const band = getChosenBand();
  if (!band) return "";
  const { bar, choice, name, photo } = render("band-choice").refs;
  photo.replaceWith(band.img ? createBandPhoto(band, "small") : "");
  name.textContent = band.name;
  const bands = getBands();
  if (bands.length < 2) {
    choice.remove();
    return bar;
  }
  bar.classList.add("has-choice");
  addOptions(
    choice,
    bands.map((other, index) => ({ value: index, label: other.name })),
  );
  choice.value = bands.indexOf(band);
  choice.addEventListener("change", () => {
    updateView({ c: Number(choice.value), l: null, lp: null });
    onChange();
  });
  return bar;
}
