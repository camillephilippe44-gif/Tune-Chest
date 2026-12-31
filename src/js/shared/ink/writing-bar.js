/**
 * Barre du bas pendant l'écriture au stylet : écrire ou découper, apprendre l'écriture, et déplier
 * les accords à toucher. Commune aux deux éditeurs de grille.
 */
import { loadTemplates } from "../dom.js";
import { getLearnedSigns } from "./chord-reader/learned-signs.js";
import { teachWriting } from "./chord-reader/teach.js";
import html from "./writing-bar.html";

const render = loadTemplates(html);

/** Ce qu'on retrouve en ouvrant l'écriture : on écrit, et les accords sont repliés. */
export const createWritingMode = () => ({ isCutting: false, isFolded: true });

/** `mode` : voir `createWritingMode` ; `onChange` redessine le bas de l'écran. */
export function createWritingBar(mode, onChange) {
  const { bar, write, cut, teach, fold } = render("writing-bar").refs;
  const change = (values) => {
    Object.assign(mode, values);
    onChange();
  };
  write.classList.toggle("on", !mode.isCutting);
  cut.classList.toggle("on", mode.isCutting);
  write.addEventListener("click", () => change({ isCutting: false }));
  cut.addEventListener("click", () => change({ isCutting: true }));
  const isLearned = getLearnedSigns().length > 0;
  teach.textContent = isLearned ? "Réapprendre mon écriture" : "Apprendre mon écriture";
  teach.addEventListener("click", () => teachWriting(onChange));
  fold.textContent = mode.isFolded ? "Accords ▴" : "Accords ▾";
  fold.ariaExpanded = String(!mode.isFolded);
  fold.addEventListener("click", () => change({ isFolded: !mode.isFolded }));
  return bar;
}
