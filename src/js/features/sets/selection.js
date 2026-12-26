/** « ☑ Sélectionner » : cocher plusieurs suites pour les partager ou les supprimer. */
import { confirmAction, getActiveTab, getSets, saveData, toast } from "../../bridges/common.js";
import { foldAll, toggle } from "./card-state.js";
import { areDraftsShown, changeDrafts } from "./drafts.js";
import { redrawList, redrawScreen } from "./redraw.js";
import { shareSets } from "./share.js";
import { render } from "./templates.js";

const MAX_NAMES = 8;
const selected = new Set();
let isActive = false;
/** Places des suites de la liste en ce moment, pour « Tout ». */
let shownSets = [];

export const isSelecting = () => isActive;
export function setShownSets(indexes) {
  shownSets = indexes;
}

function setSelecting(value) {
  isActive = value;
  selected.clear();
}

/** En changeant d'onglet, la sélection s'arrête. */
export function quitSelection() {
  setSelecting(false);
  drawSelectionBar();
}

export function fillSelectButton(button) {
  const showState = () => {
    button.classList.toggle("on", isActive);
    button.textContent = isActive ? "✓ Terminer" : "☑ Sélectionner";
  };
  showState();
  button.addEventListener("click", () => {
    setSelecting(!isActive);
    showState();
    redrawList();
  });
}

/** Toute la carte sert de case à cocher : ses autres boutons ne répondent plus. */
export function bindSelection(card, check, index) {
  const showState = () => {
    card.classList.toggle("is-selected", selected.has(index));
    check.textContent = selected.has(index) ? "☑" : "☐";
  };
  card.classList.add("is-selectable");
  showState();
  const select = (event) => {
    event.stopPropagation();
    event.preventDefault();
    toggle(selected, index);
    showState();
    drawSelectionBar();
  };
  card.addEventListener("click", select, true);
}

export function drawSelectionBar() {
  document.getElementById("ssbar")?.remove();
  if (!isActive || getActiveTab() !== "sets") return;
  const { bar, ...refs } = render("selection-bar").refs;
  const count = selected.size;
  refs.count.textContent = `${count} suite${count > 1 ? "s" : ""}`;
  refs.all.textContent = `Tout (${shownSets.length})`;
  refs.all.addEventListener("click", () => select(shownSets));
  refs.none.addEventListener("click", () => select([]));
  refs.share.disabled = !count;
  refs.share.addEventListener("click", () => shareSets([...selected].sort((a, b) => a - b)));
  refs.draft.disabled = !count;
  refs.draft.textContent = areDraftsShown() ? "✅ Valider" : "📝 Brouillon";
  refs.draft.addEventListener("click", moveSelected);
  refs.remove.disabled = !count;
  refs.remove.addEventListener("click", removeSelected);
  refs.quit.addEventListener("click", () => {
    quitSelection();
    redrawScreen();
  });
  document.body.append(bar);
}

function select(indexes) {
  selected.clear();
  for (const index of indexes) selected.add(index);
  redrawList();
}

/** Vers les brouillons, ou hors des brouillons s'ils sont affichés. */
function moveSelected() {
  const sets = [...selected].map((index) => getSets()[index]).filter(Boolean);
  quitSelection();
  changeDrafts(sets, !areDraftsShown());
}

async function removeSelected() {
  const count = selected.size;
  const isConfirmed = await confirmAction(describeRemoval(count));
  if (!isConfirmed) return;
  // De la dernière à la première : une suppression décale les suivantes.
  for (const index of [...selected].sort((a, b) => b - a)) getSets().splice(index, 1);
  foldAll();
  saveData();
  quitSelection();
  redrawScreen();
  toast("🗑 Suites supprimées", `${count} suite${count > 1 ? "s" : ""}`);
}

function describeRemoval(count) {
  const names = [...selected].map((index) => getSets()[index]?.name).filter(Boolean);
  const what = count > 1 ? `ces ${count} suites` : "cette suite";
  const list = names.slice(0, MAX_NAMES).join("\n") + (names.length > MAX_NAMES ? "\n…" : "");
  return `Supprimer ${what} ?\n\n${list}\n\nLes morceaux restent dans ton catalogue.`;
}
