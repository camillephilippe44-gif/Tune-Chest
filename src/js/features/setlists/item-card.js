/** Carte d'un élément de la setlist : enchaînement, titre, déplacement, réglages dépliés. */
import { watchDragOrder } from "../../shared/drag-order.js";
import { formatDuration } from "../../shared/duration/duration.js";
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { createTitleParts } from "../../shared/title-parts/title-parts.js";
import { confirmAction, saveData } from "../../bridges/common.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getItemColor } from "../../bridges/setlists.js";
import { createItemDetails } from "./item-details.js";
import { moveItem, NOTE } from "./items.js";
import { canPreview } from "./preview/content.js";
import { mountPreview } from "./preview/preview.js";
import { NONE, resetItems, state } from "./state.js";
import { render } from "./templates.js";
import { createTransitionBar } from "./transition/bar.js";

/** `line` : ce que l'élément affiche (numéro, titre, détail) ; `getColor` : couleur de qui présente. */
export function createItemCard({ setlist, item, index, line, getColor, refresh }) {
  const { content, refs } = render("item");
  const isNote = item.k === NOTE;

  setCssVariables(refs.card, { "--rc": getItemColor(item) });
  refs.card.classList.toggle("setlists-note", isNote);
  refs.number.textContent = isNote ? "•" : line.num;
  fillTitle(refs, line, isNote);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.duration, formatDuration(line.duration));
  if (line.musicians) refs.instruments.append(createInstrumentBadges(line.musicians));
  else refs.instruments.remove();

  const saveAndRefresh = () => {
    saveData();
    refresh();
  };
  watchDragOrder(refs.card, {
    handle: refs.handle,
    selector: ".setlists-item",
    onMove(from, to) {
      moveItem(setlist.items, from, to);
      resetItems();
      saveAndRefresh();
    },
  });
  refs.transition.replaceWith(
    createTransitionBar({ setlist, item, index, line, getColor, refresh }),
  );
  refs.edit.addEventListener("click", () => {
    const isOpen = state.editedIndex === index;
    resetItems();
    if (!isOpen) state.editedIndex = index;
    refresh();
  });
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer cet élément ?"))) return;
    setlist.items = setlist.items.filter((other) => other !== item);
    resetItems();
    saveAndRefresh();
  });

  if (canPreview(item)) {
    const itemKey = item.uid || index;
    const trigger = refs.text;
    mountPreview(refs.card, { trigger, toggle: refs.toggle, item, itemKey, setlist, refresh });
  } else refs.toggle.remove();
  if (state.editedIndex === index) refs.card.append(createItemDetails(item, refresh));
  return content;
}

/** Un set fait de ses morceaux montre la tonalité de chacun. */
function fillTitle(refs, { title, titleParts, sub, subParts }, isNote) {
  if (titleParts) refs.title.append(createTitleParts(titleParts));
  else refs.title.textContent = isNote ? `— ${title} —` : title;
  if (subParts) refs.subtitle.append(createTitleParts(subParts));
  else setTextOrRemove(refs.subtitle, !titleParts && sub);
}
