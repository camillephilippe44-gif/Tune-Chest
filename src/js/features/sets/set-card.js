/** Carte d'une suite : numéro, nom, morceaux et répertoires ; ses détails quand elle est dépliée. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { cleanSetName, displayTitle, findTune, getSets } from "../../bridges/common.js";
import { isWideLayout } from "../../bridges/catalog.js";
import { getRhythmColor } from "../../bridges/tune.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { listTunesToLearn } from "../../shared/tunes-to-learn.js";
import { contextPanel, openOnly, openSets, toggle } from "./card-state.js";
import { countBars, getCategory, getCategoryLabel } from "./category.js";
import { openSetTraining, playReminder } from "./playback.js";
import { redrawList } from "./redraw.js";
import { bindSelection, isSelecting } from "./selection.js";
import { createDetails } from "./set-details.js";
import { render } from "./templates.js";
import { openViewer } from "./viewer.js";

/**
 * `scoreDrawings` reçoit les fonctions qui dessineront les partitions, une fois la carte en place.
 * `isSelected` : la suite est ouverte dans la colonne de droite, voir list.js.
 */
export function createSetCard(set, index, scoreDrawings, { isOpen, isSelected = false }) {
  const { card, ...refs } = render("set").refs;
  const category = getCategory(set);
  card.dataset.setIndex = index;
  setCssVariables(card, { "--rc": getRhythmColor(category) });
  setTextOrRemove(refs.number, set.num ? String(set.num) : "");
  refs.name.textContent = cleanSetName(set.name);
  if (!set.priv) refs.lock.remove();
  refs.meta.textContent = `${getCategoryLabel(category)} · ${countBars(set.ids)} mes.`;
  const toLearnCount = listTunesToLearn(set).length;
  setTextOrRemove(refs.learning, toLearnCount ? `📚 ${toLearnCount}` : "");
  refs.tunes.append(...set.ids.map(createTuneName));
  fillContextTags(refs.contexts, set.ctx);
  card.classList.toggle("op", isOpen);
  card.classList.toggle("wsel", isSelected);
  fillButtons(refs, index, { isOpen, isSelected });
  if (isSelecting()) bindSelection(card, refs.check, index);
  else refs.check.remove();
  if (isOpen) card.append(createDetails(set, index, scoreDrawings));
  return card;
}

function createTuneName(id, position) {
  const tune = findTune(id);
  const { row, ...refs } = render("set-tune-name").refs;
  refs.position.textContent = position + 1;
  refs.title.textContent = displayTitle(tune ? tune.title : "?");
  setTextOrRemove(refs.key, tune?.key && tune.key !== "?" ? getKeyLabel(tune) : "");
  if (!tune?.learn) refs.learning.remove();
  return row;
}

function fillContextTags(container, contexts) {
  if (!contexts?.length) {
    container.remove();
    return;
  }
  for (const name of contexts) {
    const { tag } = render("set-context").refs;
    tag.textContent = `🗂 ${name}`;
    container.append(tag);
  }
}

function fillButtons(
  { reminder, unfold, open, practice, toggle: arrow },
  index,
  { isOpen, isSelected },
) {
  if (isSelecting()) {
    for (const button of [reminder, open, practice, arrow]) button.remove();
    return;
  }
  const toggleDetails = () => {
    if (isSelected) return;
    if (isWideLayout() && !isOpen) openOnly(index);
    else toggle(openSets, index);
    contextPanel.index = null;
    redrawList();
  };
  reminder.addEventListener("click", () => playReminder(index));
  unfold.addEventListener("click", toggleDetails);
  open.addEventListener("click", () => openViewer(index, "scores"));
  practice.addEventListener("click", () => openSetTraining(getSets()[index]));
  arrow.addEventListener("click", toggleDetails);
  arrow.classList.toggle("p", isOpen);
  arrow.textContent = isOpen ? "▴" : "▾";
  arrow.setAttribute("aria-label", isOpen ? "Réduire" : "Détails");
}
