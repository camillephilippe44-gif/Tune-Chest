/** Boutons « 1 ★ », « 2 », « ✏️ 1 »… : les grilles d'un morceau, en mesures puis libres. */
import { setTextOrRemove } from "../../shared/dom.js";
import { isFreeGridFavorite, listFreeGrids } from "../../shared/free-grids.js";
import { getAutomaticMark } from "./drawing/origin-badge.js";
import { listGrids } from "./model/tune-grids.js";
import { render } from "./templates.js";

const FREE_ICON = "✏️ ";

/** « Aoife (Dublin) » → « Aoife ». */
const getShortName = (author) => String(author).split(" (")[0];
const isShownFree = ({ e: elements }, index, shown) =>
  elements?.length || (shown.isFree && shown.index === index);

export const countGrids = (tune) => listGrids(tune).length + listFreeGrids(tune).length;

/**
 * `shown` : la grille affichée, `{ isFree, index }` ; `onChoose` reçoit la même chose.
 * `showsOrigin` : signe d'une grille automatique ; `isCompact` : numéros seuls.
 */
export function createVersionButtons(
  tune,
  shown,
  onChoose,
  { showsOrigin = false, isCompact = false } = {},
) {
  const isFreeFavorite = isFreeGridFavorite(tune);
  const star = isCompact ? "★" : " ★";
  const inBars = listGrids(tune).map((grid, index) => {
    const { button, author } = createButton({ isFree: false, index });
    setTextOrRemove(author, !isCompact && grid.from && ` · ${getShortName(grid.from)}`);
    if (showsOrigin) button.append(` ${getAutomaticMark(grid)}`);
    return button;
  });
  const free = listFreeGrids(tune).map((sheet, index) => {
    if (!isShownFree(sheet, index, shown)) return null;
    const { button, author } = createButton({ isFree: true, index });
    author.remove();
    return button;
  });
  return [...inBars, ...free.filter(Boolean)];

  function createButton({ isFree, index }) {
    const { button, number, author } = render("version-button").refs;
    const isFavorite = index === 0 && isFree === isFreeFavorite;
    button.classList.toggle("p", Boolean(shown.isFree) === isFree && shown.index === index);
    button.title = describe(isFree, index, isFavorite);
    number.textContent = `${isFree ? FREE_ICON : ""}${index + 1}${isFavorite ? star : ""}`;
    button.addEventListener("click", () => onChoose({ isFree, index }));
    return { button, author };
  }
}

function describe(isFree, index, isFavorite) {
  if (isFavorite) return "Grille préférée";
  return isFree ? `Grille libre ${index + 1}` : `Version ${index + 1}`;
}
