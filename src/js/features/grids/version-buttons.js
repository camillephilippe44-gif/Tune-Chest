/** Boutons « 1 ★ », « 2 »… : les versions de la grille d'un morceau. */
import { setTextOrRemove } from "../../shared/dom.js";
import { getAutomaticMark } from "./drawing/origin-badge.js";
import { render } from "./templates.js";

/** « Aoife (Dublin) » → « Aoife ». */
const getShortName = (author) => String(author).split(" (")[0];

/** `showsOrigin` : signe d'une grille automatique ; `isCompact` : numéros seuls. */
export function createVersionButtons(
  grids,
  shownIndex,
  onChoose,
  { showsOrigin = false, isCompact = false } = {},
) {
  return grids.map((grid, index) => {
    const { button, number, author } = render("version-button").refs;
    const isFavorite = index === 0;
    button.classList.toggle("p", index === shownIndex);
    button.title = isFavorite ? "Grille préférée" : `Version ${index + 1}`;
    number.textContent = `${index + 1}${isFavorite ? (isCompact ? "★" : " ★") : ""}`;
    setTextOrRemove(author, !isCompact && grid.from && ` · ${getShortName(grid.from)}`);
    if (showsOrigin) button.append(` ${getAutomaticMark(grid)}`);
    button.addEventListener("click", () => onChoose(index));
    return button;
  });
}
