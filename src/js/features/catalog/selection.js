/** « ☑ Sélectionner » : cocher plusieurs morceaux pour les modifier ou en faire une suite. */
import { setCssVariables } from "../../shared/dom.js";
import {
  displayTitle,
  findTune,
  getActiveTab,
  levelSymbol,
  notify,
  stopPlayback,
} from "../../bridges/common.js";
import { startSet } from "../../bridges/catalog.js";
import { getRhythmColor } from "../../bridges/tune.js";
import { toggle } from "./card-state.js";
import { redrawList } from "./redraw.js";
import { isCeilidhOnly } from "../../shared/ceilidh-tunes.js";
import { getSource } from "./source.js";
import { openSelectionDialog } from "./selection-dialog.js";
import { render } from "./templates.js";

const selected = new Set();
let isActive = false;
/** Morceaux de la liste en ce moment, pour « Tout ». */
let shownTunes = [];

export const isSelecting = () => isActive;
export function setShownTunes(tunes) {
  shownTunes = tunes;
}

/** Bouton « ☑ Sélectionner » / « ✓ Terminer ». */
export function fillSelectButton(button) {
  const showState = () => {
    button.classList.toggle("on", isActive);
    button.textContent = isActive ? "✓ Terminer" : "☑ Sélectionner";
  };
  showState();
  button.addEventListener("click", () => {
    setSelecting(!isActive);
    showState();
  });
}

function setSelecting(value) {
  isActive = value;
  selected.clear();
  refresh();
}

function refresh() {
  redrawList();
  drawSelectionBar();
}

export function createSelectableCard(tune) {
  const { refs } = render("selectable");
  const { card, check } = refs;
  const id = String(tune.id);
  setCssVariables(card, { "--rc": getRhythmColor(tune.rhythm) });
  refs.title.textContent = displayTitle(tune.title);
  refs.rhythm.textContent = tune.rhythm;
  refs.key.textContent = tune.key;
  if (tune.sty) refs.region.textContent = `🗺 ${tune.sty}`;
  else refs.region.remove();
  if (tune.lvl > 0) refs.level.textContent = ` ${levelSymbol(tune.lvl)}`;
  else refs.level.remove();
  for (const context of tune.ctx || []) {
    const { tag } = render("tag").refs;
    tag.textContent = context;
    card.lastElementChild.append(tag);
  }
  const showState = () => {
    card.classList.toggle("on", selected.has(id));
    check.textContent = selected.has(id) ? "☑" : "☐";
  };
  showState();
  card.addEventListener("click", () => {
    toggle(selected, id);
    showState();
    drawSelectionBar();
  });
  return card;
}

/** Barre du bas. Elle disparaît quand on quitte la sélection ou le catalogue. */
export function drawSelectionBar() {
  document.getElementById("selbar")?.remove();
  const isShown = isActive && (getSource() || ["cat", "learn"].includes(getActiveTab()));
  if (!isShown) return;
  const { bar, ...refs } = render("selection-bar").refs;
  refs.count.textContent = `${selected.size} sélectionné${selected.size > 1 ? "s" : ""}`;
  refs.all.textContent = `Tout (${shownTunes.length})`;
  refs.all.addEventListener("click", () => {
    for (const { id } of shownTunes) selected.add(String(id));
    refresh();
  });
  refs.none.addEventListener("click", () => {
    selected.clear();
    refresh();
  });
  refs.edit.addEventListener("click", editSelection);
  refs.createSet.addEventListener("click", createSetFromSelection);
  refs.quit.addEventListener("click", quitSelection);
  document.body.append(bar);
}

function quitSelection() {
  setSelecting(false);
  const button = document.getElementById("fsel");
  button?.classList.remove("on");
  if (button) button.textContent = "☑ Sélectionner";
}

function editSelection() {
  if (!selected.size) {
    notify("Sélectionne au moins un morceau.");
    return;
  }
  openSelectionDialog(listSelected(), {
    onChange: drawSelectionBar,
    onRemove: () => {
      selected.clear();
      drawSelectionBar();
    },
  });
}

const listSelected = () => [...selected].map(findTune).filter(Boolean);

/** Seuls les morceaux connus qui ont une partition peuvent aller dans une suite. */
function createSetFromSelection() {
  if (!selected.size) {
    notify("Sélectionne au moins un morceau.");
    return;
  }
  const playable = listSelected().filter((tune) => tune.abc && !tune.learn && !isCeilidhOnly(tune));
  if (!playable.length) {
    notify(
      "Aucun de ces morceaux n’a de partition ou n’est connu : impossible de les mettre dans une suite.",
    );
    return;
  }
  const ignoredCount = selected.size - playable.length;
  isActive = false;
  selected.clear();
  stopPlayback();
  startSet(playable.map(({ id }) => id));
  if (!ignoredCount) return;
  const plural = ignoredCount > 1 ? "s" : "";
  notify(
    `${ignoredCount} morceau${ignoredCount > 1 ? "x" : ""} ignoré${plural} (sans partition ou à apprendre).`,
  );
}
