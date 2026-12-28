/** Carte d'un élément de la setlist : titre, déplacement, réglages dépliés. */
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { confirmAction, saveData } from "../../bridges/common.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getItemColor } from "../../bridges/setlists.js";
import { createItemDetails } from "./item-details.js";
import { describePresenter, NOTE, shiftItem } from "./items.js";
import { NONE, resetItems, state } from "./state.js";
import { render } from "./templates.js";

/** `line` : ce que l'élément affiche (numéro, titre, détail). */
export function createItemCard({ setlist, item, index, line, refresh }) {
  const { content, refs } = render("item");
  const isNote = item.k === NOTE;
  const isMoving = state.movingIndex === index;

  setCssVariables(refs.card, { "--rc": getItemColor(item) });
  refs.card.classList.toggle("setlists-note", isNote);
  refs.card.classList.toggle("setlists-moving", isMoving);
  refs.number.textContent = isNote ? "•" : line.num;
  refs.title.textContent = isNote ? `— ${line.title} —` : line.title;
  setTextOrRemove(refs.tag, line.tag);
  if (line.musicians) refs.instruments.append(createInstrumentBadges(line.musicians));
  else refs.instruments.remove();
  setTextOrRemove(refs.subtitle, line.sub);
  setTextOrRemove(refs.presenter, describePresenter(line));
  refs.move.textContent = isMoving ? "✕" : "⇅";

  const saveAndRefresh = () => {
    saveData();
    refresh();
  };
  const shift = (step) => {
    if (!shiftItem(setlist.items, index, step)) return;
    state.editedIndex = NONE;
    saveAndRefresh();
  };
  refs.up.addEventListener("click", () => shift(-1));
  refs.down.addEventListener("click", () => shift(1));
  refs.move.addEventListener("click", () => {
    resetItems();
    if (!isMoving) state.movingIndex = index;
    refresh();
  });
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

  if (state.editedIndex === index) refs.card.append(createItemDetails(item, refresh));
  return content;
}
