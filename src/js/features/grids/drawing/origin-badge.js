/** D'où vient une grille : écrite à la main, ou proposée automatiquement (puis retouchée, gardée). */
import {
  AUTOMATIC,
  BY_HAND,
  getOrigin,
  KEPT,
  listFilledGrids,
  RETOUCHED,
} from "../model/tune-grids.js";
import { render } from "../templates.js";

const ORIGINS = {
  [BY_HAND]: { mark: "✍", label: "Écrite à la main", className: "is-by-hand" },
  [RETOUCHED]: { mark: "✨✍", label: "Auto, retouchée", className: "is-retouched" },
  [KEPT]: { mark: "✨✔", label: "Auto, gardée", className: "is-kept" },
  [AUTOMATIC]: { mark: "✨", label: "Proposition auto", className: "is-automatic" },
};

const describeOrigin = (grid) => ORIGINS[getOrigin(grid)];
/** Signe d'une grille automatique ; vide pour une grille écrite à la main. */
export const getAutomaticMark = (grid) =>
  getOrigin(grid) === BY_HAND ? "" : describeOrigin(grid).mark;

export function createOriginBadge(grid) {
  const { mark, label, className } = describeOrigin(grid);
  const { badge } = render("origin").refs;
  badge.classList.add(className);
  badge.title = label;
  badge.textContent = mark;
  return badge;
}

/** Signe de la grille d'un morceau dans une liste, avec le nombre de versions. */
export function createGridMark(tune) {
  const [favorite, ...others] = listFilledGrids(tune);
  if (!favorite) return document.createDocumentFragment();
  const { mark: text, className } = describeOrigin(favorite);
  const { content, refs } = render("grid-mark");
  refs.mark.classList.add(className);
  refs.mark.textContent = text;
  if (others.length) refs.count.textContent = others.length + 1;
  else refs.count.remove();
  return content;
}
