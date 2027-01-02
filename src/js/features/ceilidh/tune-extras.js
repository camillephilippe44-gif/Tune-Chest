/** Sous un morceau d'une figure : ses premières mesures, et ses grilles pour l'accompagnateur. */
import { chooseGridKind, listGrids, openGrid } from "../../bridges/grids.js";
import { listAllTunes } from "../../shared/ceilidh-tunes.js";
import { isFreeGridFavorite, listFreeGrids } from "../../shared/free-grids.js";
import { mountOpening } from "../../shared/score-view/tune-opening.js";
import { render } from "./templates.js";

/** `onChange` : une grille a pu être ajoutée. Rend une chaîne vide s'il n'y a rien à montrer. */
export function createExtras(tune, { watch, onChange }) {
  const { refs } = render("tune-extras");
  if (tune.abc) mountOpening({ ...refs, holder: refs.extras }, tune, watch);
  else refs.toggle.remove();
  const hasGrids = mountGrids(refs.grids, tune, onChange);
  return tune.abc || hasGrids ? refs.extras : "";
}

/** Le morceau d'un autre musicien se lit ; on n'y ajoute rien. */
export function mountGrids(button, tune, onChange) {
  const count = listGrids(tune).length + listFreeGrids(tune).length;
  const isMine = listAllTunes().includes(tune);
  if (!count && !isMine) {
    button.remove();
    return false;
  }
  button.textContent = count ? `🎸 ${count}` : "🎸 ＋";
  button.title = count ? "Voir les grilles, ou en ajouter une" : "Ajouter une grille";
  button.ariaLabel = button.title;
  button.addEventListener("click", () => {
    if (count) openGrid(tune, { isFree: isFreeGridFavorite(tune), index: 0 }, onChange);
    else chooseGridKind(tune, { onClose: onChange });
  });
  return true;
}
