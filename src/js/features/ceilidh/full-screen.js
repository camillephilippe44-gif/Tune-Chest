/** Programme en grand, pour le suivre pendant la soirée. */
import { displayTitle, findTune } from "../../bridges/common.js";
import { render } from "./templates.js";

export function openFullScreen({ name, sets }) {
  document.querySelector(".ceilidh-full")?.remove();
  const { refs } = render("full-screen");
  refs.name.textContent = name;
  const isSingleSet = sets.length === 1 && sets[0].name === name;
  sets.forEach((set, index) => {
    if (!isSingleSet) refs.window.append(createSetTitle(set, index));
    set.figs.forEach((figure, position) => refs.window.append(createFigure(figure, position)));
  });
  refs.close.addEventListener("click", () => refs.window.remove());
  document.body.append(refs.window);
}

function createSetTitle({ name }, index) {
  const title = document.createElement("h3");
  title.textContent = `${index + 1}. ${name}`;
  title.translate = false;
  return title;
}

function createFigure({ r: rhythm, bars, items }, position) {
  const { content, refs } = render("full-screen-figure");
  refs.title.textContent = `Figure ${position + 1} · ${rhythm} · ${bars} mes.`;
  for (const { id, k: times } of items) {
    const tune = findTune(id);
    if (tune) content.append(createTune(tune, times));
  }
  return content;
}

function createTune(tune, times) {
  const { content, refs } = render("full-screen-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = `${tune.key} · ×${times}`;
  return content;
}
