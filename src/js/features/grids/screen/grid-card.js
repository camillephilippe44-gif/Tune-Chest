/** Un morceau de l'onglet « Grilles » : ses boutons, et sa grille une fois déplié. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { displayTitle, saveData } from "../../../bridges/common.js";
import { getRhythmColor, openGrid } from "../../../bridges/grids.js";
import { openTuneExport } from "../../../bridges/sharing.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { fillCapos, setCapo } from "../capo.js";
import { deleteGrid } from "../delete-grid.js";
import { createBarGrid } from "../drawing/bar-grid.js";
import { openGridEditor } from "../editor/window.js";
import { openGridViewer } from "../full-screen/viewer.js";
import { listFilledGrids, listGrids } from "../model/tune-grids.js";
import { render } from "../templates.js";
import { countGrids, createVersionButtons } from "../version-buttons.js";

const LAST_CAPO = 10;

/** Morceaux dépliés. */
const openIds = new Set();
/** Version montrée de chaque morceau, si ce n'est pas la préférée. */
const shownVersions = new Map();

/** `redraw` redessine la liste ; `refresh` tout l'écran, quand un morceau n'a plus de grille. */
export function createGridCard(tune, { redraw, refresh }) {
  const id = String(tune.id);
  const grids = listGrids(tune);
  const version = Math.min(shownVersions.get(id) || 0, Math.max(0, grids.length - 1));
  const grid = grids[version];
  const hasGrid = Boolean(tune.grid?.m?.length);
  const isOpen = hasGrid && openIds.has(id);
  const { card, ...refs } = render("grid-card").refs;
  card.dataset.id = id;
  setCssVariables(card, { "--rc": getRhythmColor(tune.rhythm) });

  refs.title.textContent = displayTitle(tune.title);
  setTextOrRemove(refs.arrow, hasGrid && (isOpen ? "▾ " : "▸ "));
  const isPrivate = tune.priv || (hasGrid && listFilledGrids(tune).every(({ priv }) => priv));
  if (!isPrivate) refs.private.remove();
  refs.rhythm.textContent = tune.rhythm;
  refs.key.textContent = getKeyLabel(tune);
  setTextOrRemove(refs.count, grids.length > 1 && `${grids.length} grilles`);
  refs.header.addEventListener("click", () => {
    if (openIds.has(id)) openIds.delete(id);
    else openIds.add(id);
    redraw();
  });

  const edit = () => openGridEditor(id, version);
  refs.edit.addEventListener("click", edit);
  refs.createGrid.addEventListener("click", edit);
  refs.share.addEventListener("click", () => openTuneExport(tune, { grid }));
  if (hasGrid) {
    refs.view.addEventListener("click", () => openGridViewer(id, { version }));
    refs.play.addEventListener("click", () => openGridViewer(id, { version, startsNow: true }));
    refs.remove.addEventListener("click", () => deleteGrid(tune, version, refresh));
    refs.empty.remove();
  } else for (const button of [refs.view, refs.play, refs.remove]) button.remove();
  if (!tune.abc) refs.play.remove();

  if (!isOpen) {
    for (const element of [refs.capoLabel, refs.versions, refs.grid]) element.remove();
    return card;
  }
  fillCapos(refs.capo, LAST_CAPO, (capo) => capo || "—");
  refs.capo.value = grid.capo || 0;
  refs.capo.addEventListener("change", () => {
    setCapo(grid, refs.capo.value);
    saveData();
    redraw();
  });
  const showVersion = ({ isFree, index }) => {
    if (isFree) {
      openGrid(tune, { isFree, index }, refresh);
      return;
    }
    shownVersions.set(id, index);
    redraw();
  };
  if (countGrids(tune) > 1) {
    refs.versions.append(...createVersionButtons(tune, { index: version }, showVersion));
  } else refs.versions.remove();
  refs.grid.replaceWith(createBarGrid(grid));
  return card;
}
