/** Couleur d'un titre, d'un texte ou du repère d'une suite de mesures : `co`, le nom de la couleur. */
import { createTextColorDots } from "../../shared/chord-colors/chord-colors.js";
import { render } from "./templates.js";

/** Une pastille touchée peut prendre le curseur : elles restent là le temps de la toucher. */
const HIDING_DELAY = 250;

export function showElementColor(item, { co: color }) {
  if (color) item.dataset.color = color;
  else delete item.dataset.color;
}

export function setElementColor(element, color) {
  if (color) element.co = color;
  else delete element.co;
}

/** Pastilles ; `onChange` est appelée quand l'élément a changé. */
export function createElementColors(element, onChange) {
  const { refs } = render("element-colors");
  const draw = () =>
    refs.colors.replaceChildren(
      ...createTextColorDots(element.co, (color) => {
        setElementColor(element, color);
        draw();
        onChange();
      }),
    );
  draw();
  return refs.colors;
}

/** Pendant qu'on écrit dans `field`, au clavier ou au stylet, les pastilles flottent dessous. */
export function mountFloatingColors(field, item, { getElement, onChange }) {
  let colors = null;
  let timer = 0;
  field.addEventListener("focus", () => {
    clearTimeout(timer);
    if (colors) return;
    const element = getElement();
    colors = createElementColors(element, () => {
      showElementColor(item, element);
      onChange();
    });
    colors.classList.add("is-floating");
    // Toucher une couleur garde le curseur dans le texte.
    colors.addEventListener("mousedown", (event) => event.preventDefault());
    item.append(colors);
  });
  field.addEventListener("blur", () => {
    timer = setTimeout(() => {
      colors?.remove();
      colors = null;
    }, HIDING_DELAY);
  });
}
