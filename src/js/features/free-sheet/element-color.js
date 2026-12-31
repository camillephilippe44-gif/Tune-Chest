/**
 * Couleur d'un titre, d'un texte ou du repère d'une suite de mesures : `co`, son nom ou `#rrggbb`.
 */
import { createTextColorDots, showColor } from "../../shared/chord-colors/chord-colors.js";
import { render } from "./templates.js";

/** Une pastille touchée peut prendre le curseur : elles restent là le temps de la toucher. */
const HIDING_DELAY = 250;

export const showElementColor = (item, { co: color }) => showColor(item, color);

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
    colors.addEventListener("mousedown", (event) => {
      if (!event.target.closest(".own-color")) event.preventDefault();
    });
    item.append(colors);
  });
  field.addEventListener("blur", () => {
    timer = setTimeout(hide, HIDING_DELAY);
  });

  function hide() {
    // La palette est ouverte : les pastilles partent une fois la couleur choisie.
    const picker = colors?.querySelector("input");
    if (picker && picker === document.activeElement) {
      picker.addEventListener("blur", () => setTimeout(hide), { once: true });
      return;
    }
    colors?.remove();
    colors = null;
  }
}
