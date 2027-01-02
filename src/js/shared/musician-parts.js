/** Ce que fait un musicien dans un groupe : mélodie, accompagnement, ou les deux (`ro`). */
import { mountChoice } from "./choice.js";

const MELODY = "m";
const ACCOMPANIMENT = "a";
const BOTH = "b";

const NAMES = {
  [MELODY]: "Mélodie",
  [ACCOMPANIMENT]: "Accompagnement",
  [BOTH]: "Mélodie et accompagnement",
};
const BUTTONS = [
  [MELODY, "Mélodie"],
  [ACCOMPANIMENT, "Accompagnement"],
  [BOTH, "Les deux"],
];

export const isAccompanist = (musician) => [ACCOMPANIMENT, BOTH].includes(musician?.ro);

/** Vide tant que personne ne l'a dit. */
export const getPartName = (musician) => NAMES[musician?.ro] || "";

/** Remplit la rangée de boutons ; `getValue()` est vide si rien n'est choisi. */
export function mountPartChoice(row, musician) {
  const buttons = BUTTONS.map(([value, name]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.choice = value;
    button.textContent = name;
    return button;
  });
  row.replaceChildren(...buttons);
  return mountChoice(row, musician?.ro || "");
}
