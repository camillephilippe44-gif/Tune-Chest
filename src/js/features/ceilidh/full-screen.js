/** Programme en grand, pour le suivre et le corriger pendant la soirée. */
import { displayTitle } from "../../bridges/common.js";
import { openLiveFix } from "./live-fix.js";
import { describeItem, describeTimes } from "./model/items.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { render } from "./templates.js";

/** `onClose` redessine l'écran d'où l'on vient. */
export function openFullScreen({ name, sets }, onClose) {
  document.querySelector(".ceilidh-full")?.remove();
  const { refs } = render("full-screen");
  refs.name.textContent = name;
  const isSingleSet = sets.length === 1 && sets[0].name === name;
  const draw = () => {
    refs.sets.replaceChildren();
    sets.forEach((set, index) => {
      if (!isSingleSet) refs.sets.append(createSetTitle(set, index));
      set.figs.forEach((figure, position) =>
        refs.sets.append(createFigure(set, figure, position, draw)),
      );
    });
  };
  draw();
  refs.close.addEventListener("click", () => {
    refs.window.remove();
    onClose();
  });
  document.body.append(refs.window);
}

function createSetTitle({ name }, index) {
  const title = document.createElement("h3");
  title.textContent = `${index + 1}. ${name}`;
  title.translate = false;
  return title;
}

function createFigure(set, figure, position, redraw) {
  const { r: rhythm, bars, items, n: remark } = figure;
  const { content, refs } = render("full-screen-figure");
  refs.title.textContent = `Figure ${position + 1} · ${rhythm}${bars ? ` · ${bars} mes.` : ""}`;
  setTextOrRemove(refs.remark, remark);
  refs.fix.addEventListener("click", () => openLiveFix(set, figure, redraw));
  for (const item of items) {
    const tune = describeItem(item);
    if (tune) content.append(createTune(tune, item));
  }
  return content;
}

function createTune(tune, item) {
  const { content, refs } = render("full-screen-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = [tune.key, describeTimes(item), item.n].filter(Boolean).join(" · ");
  return content;
}
