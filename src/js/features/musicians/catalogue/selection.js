/** « ☑ Sélectionner » : cocher plusieurs morceaux d'un musicien pour les importer d'un coup. */
import { updateCssVariables } from "../../../shared/dom.js";
import { describeMusician } from "../../../shared/legacy-messages.js";
import { importTunes } from "../importing/import-tunes.js";
import { render } from "../templates.js";

const SPACE_ABOVE_BAR = 10;

const selected = new Set();
/** Cartes affichées : identifiant du morceau → fonction qui coche ou décoche la carte. */
const cards = new Map();
let isActive = false;
let options = null;

export const isSelecting = () => isActive;

export function toggleSelecting() {
  isActive = !isActive;
  selected.clear();
}

/** Quand on part vers un autre écran. */
export function quitSelection() {
  isActive = false;
  selected.clear();
  removeBar();
}

/** Rend une carte cochable ; `showState` reçoit `true` si elle est cochée. */
export function makeSelectable(card, { id }, showState) {
  cards.set(id, showState);
  showState(selected.has(id));
  card.addEventListener("click", () => {
    if (!selected.delete(id)) selected.add(id);
    showState(selected.has(id));
    drawSelectionBar();
  });
}

/**
 * Barre du bas. `tunes` : tout le catalogue ; `selectable` : ce que « Tout » coche ;
 * `onQuit` : redessine la liste sans les cases.
 */
export function drawSelectionBar(newOptions = options) {
  options = newOptions;
  removeBar();
  if (!isActive) {
    cards.clear();
    return;
  }
  const { bar, ...refs } = render("musician-selection").refs;
  const count = selected.size;
  refs.count.textContent = `${count} sélectionné${count > 1 ? "s" : ""}`;
  refs.all.textContent = `Tout (${options.selectable.length})`;
  refs.import.textContent = `📥 Importer${count ? ` (${count})` : ""}`;
  refs.import.disabled = !count;
  refs.learn.disabled = !count;
  refs.all.addEventListener("click", () => {
    for (const { id } of options.selectable) selected.add(id);
    refresh();
  });
  refs.none.addEventListener("click", () => {
    selected.clear();
    refresh();
  });
  refs.import.addEventListener("click", () => importSelected());
  refs.learn.addEventListener("click", () => importSelected({ learn: true }));
  refs.quit.addEventListener("click", () => {
    quitSelection();
    options.onQuit();
  });
  document.body.append(bar);
  document.body.classList.add("has-musician-selection");
  updateCssVariables(document.body, {
    "--musician-selection-height": `${bar.offsetHeight + SPACE_ABOVE_BAR}px`,
  });
}

function removeBar() {
  document.getElementById("musbar")?.remove();
  document.body.classList.remove("has-musician-selection");
}

function refresh() {
  for (const [id, showState] of cards) showState(selected.has(id));
  drawSelectionBar();
}

function importSelected(changes = {}) {
  const { musician, tunes } = options;
  const chosen = tunes.filter(({ id }) => selected.has(id));
  quitSelection();
  importTunes(
    chosen.map((tune) => ({ ...tune, ...changes })),
    [],
    describeMusician(musician.user_id, musician.pseudo),
  );
}
