/** Icônes dessinées de l'appli. */
import { loadTemplates } from "../dom.js";
import actions from "./actions.html";
import music from "./music.html";
import objects from "./objects.html";

const render = loadTemplates(music + actions + objects);

/** Trait commun à toutes les icônes ; elles prennent la couleur du texte autour. */
const STROKE = {
  class: "ic",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.9",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
};

/** `name` : identifiant d'une icône dans music.html, actions.html ou objects.html. */
export function createIcon(name) {
  const icon = render(name).content.firstElementChild;
  for (const [attribute, value] of Object.entries(STROKE)) icon.setAttribute(attribute, value);
  return icon;
}
