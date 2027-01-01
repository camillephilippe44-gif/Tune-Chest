/**
 * Rangée commune au plein écran d'une grille en mesures et à la fenêtre d'une grille libre : toutes
 * les grilles du morceau, ＋, l'étoile et la suppression.
 */
import { saveData } from "../../bridges/common.js";
import { chooseGridKind, openGrid, redrawCurrentScreen } from "../../bridges/grids.js";
import { last } from "../../shared/lists.js";
import {
  isFreeGridFavorite,
  listFreeGrids,
  setFreeGridFavorite,
  setFreeGrids,
} from "../../shared/free-grids.js";
import { deleteFreeGrid, deleteGrid } from "./delete-grid.js";
import { listGrids, setGrids } from "./model/tune-grids.js";
import { render } from "./templates.js";
import { createVersionButtons } from "./version-buttons.js";

const WINDOWS = "#svmod, .free-window";

/** Ferme la fenêtre qui montre la rangée. */
let leaveShown = () => {};

/**
 * `shown` : la grille affichée, `{ isFree, index }` ; `onChoose(index)` en montre une autre de la même
 * sorte, dans la même fenêtre ; `onLeave` ferme la fenêtre.
 */
export function createGridBar(tune, shown, { onChoose, onLeave, isReadOnly = false }) {
  leaveShown = onLeave;
  const { isFree, index } = shown;
  const { content, refs } = render("grid-viewer-versions");
  const show = (next) => {
    if (next.isFree === isFree) onChoose(next.index);
    else {
      onLeave();
      openGrid(tune, next);
    }
  };
  refs.buttons.append(...createVersionButtons(tune, shown, show, { showsOrigin: true }));
  const isFavorite = index === 0 && isFreeGridFavorite(tune) === isFree;
  if (isFavorite || isReadOnly) refs.makeFavorite.remove();
  if (isReadOnly) for (const button of [refs.create, refs.remove]) button.remove();

  refs.makeFavorite.addEventListener("click", () => {
    makeFavorite(tune, shown);
    saveData();
    onChoose(0);
  });
  refs.create.addEventListener("click", () =>
    chooseGridKind(tune, { onClose: redrawCurrentScreen, onStart: onLeave }),
  );
  refs.remove.addEventListener("click", () => {
    const remove = isFree ? deleteFreeGrid : deleteGrid;
    remove(
      tune,
      index,
      (next) => showNext(next),
      () => showRestored(tune, shown),
    );
  });
  return content;

  /** `next` : numéro d'une grille de la même sorte, ou `null` : on passe alors à l'autre sorte. */
  function showNext(next) {
    if (next !== null) {
      onChoose(next);
      return;
    }
    onLeave();
    redrawCurrentScreen();
    const others = isFree ? listGrids(tune) : listFreeGrids(tune);
    if (others.length) openGrid(tune, { isFree: !isFree, index: 0 });
  }
}

/** Après « Annuler » : la grille revient à l'écran, si une fenêtre de grille est encore ouverte. */
function showRestored(tune, shown) {
  const isOpen = Boolean(last([...document.querySelectorAll(WINDOWS)]));
  if (isOpen) {
    leaveShown();
    openGrid(tune, shown);
  } else redrawCurrentScreen();
}

/** La préférée passe en tête de sa sorte, et l'étoile va à cette sorte. */
function makeFavorite(tune, { isFree, index }) {
  const grids = isFree ? listFreeGrids(tune) : listGrids(tune);
  const ordered = [grids[index], ...grids.filter((grid, other) => other !== index)];
  if (isFree) setFreeGrids(tune, ordered);
  else setGrids(tune, ordered);
  setFreeGridFavorite(tune, isFree);
}
