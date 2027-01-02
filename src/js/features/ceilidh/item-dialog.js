/** Fenêtre qui corrige un morceau d'une figure : tours, mesures d'un tour, partie en plus, remarque. */
import { openDialog } from "../../shared/dom.js";
import { displayTitle, saveData } from "../../bridges/common.js";
import {
  addPart,
  changeTimes,
  countItemBars,
  describeItem,
  getTourBars,
  setRemark,
  setTourBars,
} from "./model/items.js";
import { render } from "./templates.js";

const MAX_BARS = 600;

/** `onReplace` : choisir un autre morceau à la place. */
export function openItemDialog(item, { onReplace, onClose }) {
  const { refs } = render("item-dialog");
  const close = openDialog(refs.dialog, onClose);
  for (const button of [refs.close, refs.done]) button.addEventListener("click", close);
  refs.title.textContent = displayTitle(describeItem(item).title);
  const draw = () => {
    refs.times.textContent = `×${item.k || 1}`;
    refs.tour.value = getTourBars(item) || "";
    const extra = item.b || 0;
    refs.extra.textContent = extra > 0 ? `+${extra}` : `${extra}`;
    refs.total.textContent = `${countItemBars(item)} mesures`;
  };
  const change = (apply) => () => {
    apply();
    saveData();
    draw();
  };
  refs.fewer.addEventListener(
    "click",
    change(() => changeTimes(item, -1)),
  );
  refs.more.addEventListener(
    "click",
    change(() => changeTimes(item, 1)),
  );
  refs.shorter.addEventListener(
    "click",
    change(() => addPart(item, -1)),
  );
  refs.longer.addEventListener(
    "click",
    change(() => addPart(item, 1)),
  );
  refs.tour.addEventListener(
    "change",
    change(() => setTourBars(item, Math.min(MAX_BARS, Math.round(Number(refs.tour.value)) || 0))),
  );
  refs.remark.value = item.n || "";
  refs.remark.addEventListener(
    "change",
    change(() => setRemark(item, refs.remark.value.trim())),
  );
  refs.replace.addEventListener("click", () => {
    close();
    onReplace();
  });
  draw();
}
