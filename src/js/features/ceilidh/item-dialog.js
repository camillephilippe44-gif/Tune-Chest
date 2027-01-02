/** Fenêtre qui corrige un morceau d'une figure : tours, mesures d'un tour, partie en plus, remarque. */
import { openDialog } from "../../shared/dom.js";
import { displayTitle, saveData } from "../../bridges/common.js";
import { getGridNote, isGridToCheck, setGridNote, toggleGridCheck } from "./model/grid-check.js";
import {
  changeTimes,
  countItemBars,
  describeItem,
  getItemTune,
  getTourBars,
  listItemUnits,
  listRemoved,
  setRemark,
  setTourBars,
  toggleReview,
  toggleUnit,
} from "./model/items.js";
import { render } from "./templates.js";
import { chooseVersion, editScoreOf } from "./tune-version.js";

const MAX_BARS = 600;

/** `onReplace` : choisir un autre morceau à la place ; `onGet` : trouver celui que l'on n'a pas. */
export function openItemDialog(item, { onReplace, onGet, onClose }) {
  const { refs } = render("item-dialog");
  const close = openDialog(refs.dialog, onClose);
  for (const button of [refs.close, refs.done]) button.addEventListener("click", close);
  refs.title.textContent = displayTitle(describeItem(item).title);
  const draw = () => {
    refs.times.textContent = `×${item.k || 1}`;
    refs.tour.value = getTourBars(item) || "";
    drawParts(refs, item, change);
    refs.gridCheck.checked = isGridToCheck(item);
    refs.gridNote.hidden = !isGridToCheck(item);
    refs.review.textContent = item.rv ? "✓ C’est revu" : "⚑ À revoir";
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
  refs.tour.addEventListener(
    "change",
    change(() => setTourBars(item, Math.min(MAX_BARS, Math.round(Number(refs.tour.value)) || 0))),
  );
  refs.review.addEventListener(
    "click",
    change(() => toggleReview(item)),
  );
  refs.gridCheck.addEventListener(
    "change",
    change(() => toggleGridCheck(item)),
  );
  refs.gridNote.value = getGridNote(item);
  refs.gridNote.addEventListener(
    "change",
    change(() => setGridNote(item, refs.gridNote.value.trim())),
  );
  refs.remark.value = item.n || "";
  refs.remark.addEventListener(
    "change",
    change(() => setRemark(item, refs.remark.value.trim())),
  );
  const closeThen = (action) => () => {
    close();
    action();
  };
  refs.replace.addEventListener("click", closeThen(onReplace));
  const tune = getItemTune(item);
  if (!tune) refs.version.textContent = "＋ Trouver sa partition";
  refs.version.addEventListener(
    "click",
    closeThen(tune ? () => chooseVersion(item, onClose) : onGet),
  );
  if (!tune?.abc) refs.score.remove();
  refs.score.addEventListener(
    "click",
    closeThen(() => editScoreOf(item, onClose)),
  );
  draw();
}

/** Une ligne par tour, un bouton par partie : enfoncé, on la joue. */
function drawParts({ parts, tours, unclear }, item, change) {
  const units = listItemUnits(item);
  parts.hidden = !units.length;
  unclear.hidden = !item.b || Boolean(item.p);
  tours.replaceChildren(
    ...listRemoved(item).map((missing, index) => {
      const { tour, number } = render("item-tour").refs;
      number.textContent = `Tour ${index + 1}`;
      tour.append(
        ...units.map(({ name }, place) => {
          const { unit } = render("item-unit").refs;
          unit.textContent = name;
          unit.setAttribute("aria-pressed", !missing.includes(place));
          unit.addEventListener(
            "click",
            change(() => toggleUnit(item, index, place)),
          );
          return unit;
        }),
      );
      return tour;
    }),
  );
}
